package declared

import (
	"go/ast"
	"go/token"
	"go/types"
	"strings"

	"golang.org/x/tools/go/analysis"
)

type Kind int

const (
	Func Kind = iota
	Method
	Type
	Const
	Var
)

type Name struct {
	Ident      *ast.Ident
	Kind       Kind
	Enumerated bool
	Object     types.Object
}

func (n Name) Returned() *types.Named {
	return element(n.firstResult())
}

func (n Name) Listed() bool {
	slice, ok := types.Unalias(dereferenced(n.firstResult())).(*types.Slice)
	if !ok {
		return false
	}
	_, named := types.Unalias(dereferenced(slice.Elem())).(*types.Named)
	return named
}

func (n Name) Constructed() *types.Named {
	named, _ := types.Unalias(dereferenced(n.firstResult())).(*types.Named)
	return named
}

func (n Name) firstResult() types.Type {
	function, ok := n.Object.(*types.Func)
	if !ok || function.Signature().Results().Len() == 0 {
		return nil
	}
	return function.Signature().Results().At(0).Type()
}

func (n Name) Receiver() types.Type {
	function, ok := n.Object.(*types.Func)
	if !ok || function.Signature().Recv() == nil {
		return nil
	}
	return pointerTo(function.Signature().Recv().Type())
}

func (n Name) Takes(object types.Object) bool {
	function, ok := n.Object.(*types.Func)
	if !ok {
		return false
	}
	for parameter := range function.Signature().Params().Variables() {
		if taken := element(parameter.Type()); taken != nil && taken.Obj() == object {
			return true
		}
	}
	return false
}

func Siblings(pass *analysis.Pass) [][]Name {
	packageLevel := []Name{}
	methods := map[string][]Name{}
	var receivers []string
	for _, file := range authored(pass) {
		for _, declaration := range file.Decls {
			switch declaration := declaration.(type) {
			case *ast.FuncDecl:
				receiver := ReceiverName(declaration)
				if receiver == "" {
					packageLevel = appendNamed(packageLevel, named(pass, declaration.Name, Func))
					continue
				}
				if _, seen := methods[receiver]; !seen {
					receivers = append(receivers, receiver)
				}
				methods[receiver] = appendNamed(methods[receiver], named(pass, declaration.Name, Method))
			case *ast.GenDecl:
				packageLevel = append(packageLevel, specNames(pass, declaration)...)
			}
		}
	}
	groups := [][]Name{packageLevel}
	for _, receiver := range receivers {
		groups = append(groups, methods[receiver])
	}
	return groups
}

func ReceiverName(function *ast.FuncDecl) string {
	if function.Recv == nil || len(function.Recv.List) == 0 {
		return ""
	}
	expression := function.Recv.List[0].Type
	for {
		switch typed := expression.(type) {
		case *ast.StarExpr:
			expression = typed.X
		case *ast.IndexExpr:
			expression = typed.X
		case *ast.IndexListExpr:
			expression = typed.X
		case *ast.Ident:
			return typed.Name
		default:
			return ""
		}
	}
}

func authored(pass *analysis.Pass) []*ast.File {
	files := make([]*ast.File, 0, len(pass.Files))
	for _, file := range pass.Files {
		path := pass.Fset.Position(file.Pos()).Filename
		if strings.HasSuffix(path, "_test.go") || ast.IsGenerated(file) {
			continue
		}
		files = append(files, file)
	}
	return files
}

func specNames(pass *analysis.Pass, declaration *ast.GenDecl) []Name {
	var names []Name
	for _, spec := range declaration.Specs {
		switch spec := spec.(type) {
		case *ast.TypeSpec:
			names = appendNamed(names, named(pass, spec.Name, Type))
		case *ast.ValueSpec:
			kind := Var
			if declaration.Tok == token.CONST {
				kind = Const
			}
			for _, ident := range spec.Names {
				names = appendNamed(names, named(pass, ident, kind))
			}
		}
	}
	return names
}

func named(pass *analysis.Pass, ident *ast.Ident, kind Kind) Name {
	object := pass.TypesInfo.Defs[ident]
	return Name{Ident: ident, Kind: kind, Object: object, Enumerated: isEnumerated(pass, kind, object)}
}

func isEnumerated(pass *analysis.Pass, kind Kind, object types.Object) bool {
	if (kind != Const && kind != Var) || object == nil {
		return false
	}
	named, ok := types.Unalias(object.Type()).(*types.Named)
	if !ok {
		return false
	}
	return kind == Const || named.Obj().Pkg() == pass.Pkg
}

func dereferenced(t types.Type) types.Type {
	if pointer, ok := types.Unalias(t).(*types.Pointer); ok {
		return pointer.Elem()
	}
	return t
}

func pointerTo(t types.Type) types.Type {
	if pointer, ok := types.Unalias(t).(*types.Pointer); ok {
		return pointer
	}
	return types.NewPointer(t)
}

func element(t types.Type) *types.Named {
	for {
		switch typed := types.Unalias(t).(type) {
		case *types.Pointer:
			t = typed.Elem()
		case *types.Slice:
			t = typed.Elem()
		case *types.Map:
			t = typed.Elem()
		case *types.Named:
			yielded, ok := iterated(typed)
			if !ok {
				return typed
			}
			t = yielded
		default:
			return nil
		}
	}
}

func iterated(named *types.Named) (types.Type, bool) {
	object := named.Obj()
	if object.Pkg() == nil || object.Pkg().Path() != "iter" || named.TypeArgs().Len() == 0 {
		return nil, false
	}
	switch object.Name() {
	case "Seq", "Seq2":
		return named.TypeArgs().At(named.TypeArgs().Len() - 1), true
	}
	return nil, false
}

func appendNamed(names []Name, name Name) []Name {
	if name.Ident.Name == "_" || name.Ident.Name == "init" {
		return names
	}
	return append(names, name)
}
