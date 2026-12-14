package featureenvy

import (
	"errors"
	"go/ast"
	"go/parser"
	"go/token"
	"go/types"
	"slices"
	"strconv"
	"strings"
	"sync"

	"github.com/golangci/plugin-module-register/register"
	"golang.org/x/tools/go/analysis"
)

func init() {
	register.Plugin("featureenvy", New)
}

type settings struct {
	Module  string   `json:"module"`
	Foreign []string `json:"foreign"`
}

type plugin struct {
	repository repository
	generated  generatedFiles
}

func New(raw any) (register.LinterPlugin, error) {
	decoded, err := register.DecodeSettings[settings](raw)
	if err != nil {
		return nil, err
	}
	if decoded.Module == "" {
		return nil, errors.New("featureenvy settings: module is required to tell repository packages from foreign ones")
	}
	return &plugin{repository: repository{module: decoded.Module, foreign: decoded.Foreign}}, nil
}

func (p *plugin) BuildAnalyzers() ([]*analysis.Analyzer, error) {
	return []*analysis.Analyzer{{
		Name:      "featureenvy",
		Doc:       "find free functions that read only one type they could become a method of",
		Run:       p.run,
		FactTypes: []analysis.Fact{new(directImports)},
	}}, nil
}

func (p *plugin) GetLoadMode() string {
	return register.LoadModeTypesInfo
}

func (p *plugin) run(pass *analysis.Pass) (any, error) {
	if canBeOwner(pass) {
		pass.ExportPackageFact(declaredImports(pass))
	}
	if supportsTests(pass) {
		return nil, nil
	}
	for _, file := range pass.Files {
		if isTestFile(pass, file) || ast.IsGenerated(file) {
			continue
		}
		for _, declaration := range file.Decls {
			function, ok := declaration.(*ast.FuncDecl)
			if !ok || function.Recv != nil || function.Body == nil || function.Type.TypeParams != nil {
				continue
			}
			if owner := p.envied(pass, function); owner != nil {
				name := types.TypeString(owner, packageName(pass.Pkg))
				pass.Reportf(function.Name.Pos(), "%s reads %s and no other type it could own; make it a method of %s", function.Name.Name, name, name)
			}
		}
	}
	return nil, nil
}

type directImports struct {
	Paths []string
}

func (*directImports) AFact() {}

func (d *directImports) String() string {
	return strings.Join(d.Paths, " ")
}

func (d *directImports) includes(path string) bool {
	return slices.Contains(d.Paths, path)
}

func canBeOwner(pass *analysis.Pass) bool {
	// golangci-lint v2.7.0 reads pass.Files[0] when exporting a fact (pkg/goanalysis/runner_checker.go:424).
	return pass.Pkg.Name() != "main" && len(pass.Files) > 0
}

func declaredImports(pass *analysis.Pass) *directImports {
	var paths []string
	for _, file := range pass.Files {
		if isTestFile(pass, file) {
			continue
		}
		for _, spec := range file.Imports {
			if path, err := strconv.Unquote(spec.Path.Value); err == nil {
				paths = append(paths, path)
			}
		}
	}
	slices.Sort(paths)
	return &directImports{Paths: slices.Compact(paths)}
}

func supportsTests(pass *analysis.Pass) bool {
	return slices.ContainsFunc(pass.Files, func(file *ast.File) bool {
		return !isTestFile(pass, file) && slices.ContainsFunc(file.Imports, func(spec *ast.ImportSpec) bool {
			return spec.Path.Value == `"testing"`
		})
	})
}

func isTestFile(pass *analysis.Pass, file *ast.File) bool {
	return strings.HasSuffix(pass.Fset.Position(file.Pos()).Filename, "_test.go")
}

func packageName(current *types.Package) types.Qualifier {
	return func(pkg *types.Package) string {
		if pkg == current {
			return ""
		}
		return pkg.Name()
	}
}

func (p *plugin) envied(pass *analysis.Pass, function *ast.FuncDecl) *types.Named {
	owner := p.soleReadOwner(pass, function)
	if owner == nil {
		return nil
	}
	signature := pass.TypesInfo.Defs[function.Name].Type().(*types.Signature)
	if constructs(pass.Pkg, owner, signature.Results()) {
		return nil
	}
	if !fitsOwnerPackage(pass, function, owner.Obj().Pkg()) {
		return nil
	}
	return owner
}

func (p *plugin) soleReadOwner(pass *analysis.Pass, function *ast.FuncDecl) *types.Named {
	parameters := p.ownableParameters(pass, function)
	if len(parameters) == 0 {
		return nil
	}
	written := writtenTargets(function.Body)
	var read []types.Object
	ast.Inspect(function.Body, func(node ast.Node) bool {
		for _, value := range inspectedValues(pass, node, written) {
			identifier := baseIdentifier(value)
			if identifier == nil {
				continue
			}
			object := pass.TypesInfo.Uses[identifier]
			if _, isParameter := parameters[object]; isParameter && !slices.Contains(read, object) {
				read = append(read, object)
			}
		}
		return true
	})
	if len(read) != 1 {
		return nil
	}
	return parameters[read[0]]
}

func inspectedValues(pass *analysis.Pass, node ast.Node, written map[ast.Expr]struct{}) []ast.Expr {
	if expression, ok := node.(ast.Expr); ok {
		if _, skip := written[expression]; skip {
			return nil
		}
	}
	switch expression := node.(type) {
	case *ast.SelectorExpr:
		selection := pass.TypesInfo.Selections[expression]
		if selection == nil || selection.Kind() == types.MethodExpr {
			return nil
		}
		return []ast.Expr{expression.X}
	case *ast.StarExpr:
		return []ast.Expr{expression.X}
	case *ast.IndexExpr:
		return []ast.Expr{expression.X}
	case *ast.RangeStmt:
		return []ast.Expr{expression.X}
	case *ast.SwitchStmt:
		return operandValues(pass, expression.Tag)
	case *ast.UnaryExpr:
		if expression.Op == token.AND {
			return nil
		}
		return operandValues(pass, expression.X)
	case *ast.BinaryExpr:
		if isNil(pass, expression.X) || isNil(pass, expression.Y) {
			return nil
		}
		return operandValues(pass, expression.X, expression.Y)
	}
	return nil
}

func operandValues(pass *analysis.Pass, operands ...ast.Expr) []ast.Expr {
	var values []ast.Expr
	for _, operand := range operands {
		identifier, ok := ast.Unparen(operand).(*ast.Ident)
		if !ok {
			continue
		}
		if object := pass.TypesInfo.Uses[identifier]; object != nil && !isPointer(object.Type()) {
			values = append(values, identifier)
		}
	}
	return values
}

func isNil(pass *analysis.Pass, expression ast.Expr) bool {
	identifier, ok := ast.Unparen(expression).(*ast.Ident)
	if !ok {
		return false
	}
	_, isNilObject := pass.TypesInfo.Uses[identifier].(*types.Nil)
	return isNilObject
}

func isPointer(t types.Type) bool {
	_, ok := types.Unalias(t).(*types.Pointer)
	return ok
}

func (p *plugin) ownableParameters(pass *analysis.Pass, function *ast.FuncDecl) map[types.Object]*types.Named {
	parameters := make(map[types.Object]*types.Named)
	for _, field := range function.Type.Params.List {
		for _, name := range field.Names {
			object := pass.TypesInfo.Defs[name]
			if object == nil {
				continue
			}
			if owner := p.ownable(pass, object.Type()); owner != nil {
				parameters[object] = owner
			}
		}
	}
	return parameters
}

func (p *plugin) ownable(pass *analysis.Pass, t types.Type) *types.Named {
	named, ok := types.Unalias(dereferenced(t)).(*types.Named)
	if !ok || types.IsInterface(named) || isParameterObject(named) {
		return nil
	}
	pkg := named.Obj().Pkg()
	if pkg == nil || (pkg.Path() != pass.Pkg.Path() && !p.repository.contains(pkg)) {
		return nil
	}
	if p.generated.declares(pass.Fset.Position(named.Obj().Pos()).Filename) {
		return nil
	}
	return named
}

func isParameterObject(named *types.Named) bool {
	name := named.Obj().Name()
	return strings.HasSuffix(name, "Input") || strings.HasSuffix(name, "Params")
}

func dereferenced(t types.Type) types.Type {
	if pointer, ok := types.Unalias(t).(*types.Pointer); ok {
		return pointer.Elem()
	}
	return t
}

func declaredType(t types.Type) *types.Named {
	for {
		switch typ := types.Unalias(t).(type) {
		case *types.Pointer:
			t = typ.Elem()
		case *types.Slice:
			t = typ.Elem()
		case *types.Array:
			t = typ.Elem()
		case *types.Map:
			t = typ.Elem()
		case *types.Named:
			return typ
		default:
			return nil
		}
	}
}

func writtenTargets(body *ast.BlockStmt) map[ast.Expr]struct{} {
	written := make(map[ast.Expr]struct{})
	ast.Inspect(body, func(node ast.Node) bool {
		switch expression := node.(type) {
		case *ast.AssignStmt:
			if expression.Tok == token.ASSIGN {
				for _, lhs := range expression.Lhs {
					markChain(written, lhs)
				}
			}
		case *ast.UnaryExpr:
			if expression.Op == token.AND {
				markChain(written, expression.X)
			}
		}
		return true
	})
	return written
}

func markChain(written map[ast.Expr]struct{}, target ast.Expr) {
	for {
		switch typ := target.(type) {
		case *ast.SelectorExpr:
			written[typ] = struct{}{}
			target = typ.X
		case *ast.StarExpr:
			written[typ] = struct{}{}
			target = typ.X
		case *ast.IndexExpr:
			written[typ] = struct{}{}
			target = typ.X
		case *ast.ParenExpr:
			target = typ.X
		default:
			return
		}
	}
}

func baseIdentifier(expression ast.Expr) *ast.Ident {
	for {
		switch typ := expression.(type) {
		case *ast.Ident:
			return typ
		case *ast.ParenExpr:
			expression = typ.X
		case *ast.StarExpr:
			expression = typ.X
		default:
			return nil
		}
	}
}

func constructs(pkg *types.Package, owner *types.Named, results *types.Tuple) bool {
	for result := range results.Variables() {
		target := declaredType(result.Type())
		if target != nil && target.Obj() != owner.Obj() && target.Obj().Pkg() == pkg {
			return true
		}
	}
	return false
}

func fitsOwnerPackage(pass *analysis.Pass, function *ast.FuncDecl, owner *types.Package) bool {
	if owner.Path() == pass.Pkg.Path() {
		return true
	}
	var ownerImports directImports
	if !pass.ImportPackageFact(owner, &ownerImports) {
		return false
	}
	self := pass.TypesInfo.Defs[function.Name]
	fits := true
	ast.Inspect(function, func(node ast.Node) bool {
		identifier, ok := node.(*ast.Ident)
		if !ok || !fits {
			return fits
		}
		needed := neededPackage(pass, identifier, self)
		if needed != nil && needed != owner && !ownerImports.includes(needed.Path()) {
			fits = false
		}
		return fits
	})
	return fits
}

func neededPackage(pass *analysis.Pass, identifier *ast.Ident, self types.Object) *types.Package {
	object := pass.TypesInfo.Uses[identifier]
	if imported, ok := object.(*types.PkgName); ok {
		return imported.Imported()
	}
	if object == nil || object == self || object.Pkg() != pass.Pkg || object.Parent() != pass.Pkg.Scope() {
		return nil
	}
	return pass.Pkg
}

type generatedFiles struct {
	headers sync.Map
}

func (g *generatedFiles) declares(filename string) bool {
	if filename == "" {
		return false
	}
	if known, ok := g.headers.Load(filename); ok {
		return known.(bool)
	}
	file, err := parser.ParseFile(token.NewFileSet(), filename, nil, parser.PackageClauseOnly|parser.ParseComments)
	generated := err == nil && ast.IsGenerated(file)
	g.headers.Store(filename, generated)
	return generated
}

type repository struct {
	module  string
	foreign []string
}

func (r repository) contains(pkg *types.Package) bool {
	if slices.ContainsFunc(r.foreign, func(foreign string) bool { return within(pkg.Path(), foreign) }) {
		return false
	}
	return within(pkg.Path(), r.module)
}

func within(path, root string) bool {
	return path == root || strings.HasPrefix(path, root+"/")
}
