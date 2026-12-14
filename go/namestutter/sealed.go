package namestutter

import (
	"go/ast"
	"go/types"
	"slices"

	"golang.org/x/tools/go/analysis"

	"github.com/jeangnc/tenets/go/internal/declared"
)

type variants map[types.Object]bool

func sealedVariants(pass *analysis.Pass) variants {
	interfaces, concrete := declaredTypes(pass.Pkg)
	empty := emptyMethods(pass)
	found := variants{}
	for _, marker := range interfaces {
		if !isMarkerShape(marker) {
			continue
		}
		implementers := slices.DeleteFunc(slices.Clone(concrete), func(candidate *types.Named) bool {
			return !types.Implements(types.NewPointer(candidate), marker)
		})
		if !allEmpty(pass.Pkg, implementers, marker, empty) {
			continue
		}
		for _, implementer := range implementers {
			found[implementer.Obj()] = true
		}
	}
	return found
}

func (v variants) include(name declared.Name) bool {
	return name.Kind == declared.Type && v[name.Object]
}

func declaredTypes(pkg *types.Package) (interfaces []*types.Interface, concrete []*types.Named) {
	scope := pkg.Scope()
	for _, name := range scope.Names() {
		declaration, ok := scope.Lookup(name).(*types.TypeName)
		if !ok || declaration.IsAlias() {
			continue
		}
		named, ok := declaration.Type().(*types.Named)
		if !ok || named.TypeParams().Len() > 0 {
			continue
		}
		if contract, ok := named.Underlying().(*types.Interface); ok {
			interfaces = append(interfaces, contract)
			continue
		}
		concrete = append(concrete, named)
	}
	return interfaces, concrete
}

func emptyMethods(pass *analysis.Pass) map[types.Object]bool {
	empty := map[types.Object]bool{}
	for _, file := range pass.Files {
		for _, declaration := range file.Decls {
			function, ok := declaration.(*ast.FuncDecl)
			if ok && function.Recv != nil && function.Body != nil && len(function.Body.List) == 0 {
				empty[pass.TypesInfo.Defs[function.Name]] = true
			}
		}
	}
	return empty
}

func isMarkerShape(contract *types.Interface) bool {
	if contract.NumMethods() == 0 {
		return false
	}
	for method := range contract.Methods() {
		signature := method.Signature()
		if method.Exported() || signature.Params().Len() > 0 || signature.Results().Len() > 0 {
			return false
		}
	}
	return true
}

func allEmpty(pkg *types.Package, implementers []*types.Named, contract *types.Interface, empty map[types.Object]bool) bool {
	for _, implementer := range implementers {
		for method := range contract.Methods() {
			implementation, _, _ := types.LookupFieldOrMethod(types.NewPointer(implementer), true, pkg, method.Name())
			if !empty[implementation] {
				return false
			}
		}
	}
	return true
}
