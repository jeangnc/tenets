package namestutter

import (
	"go/types"
	"slices"

	"github.com/jeangnc/tenets/go/internal/declared"
)

type contracts []*types.Interface

func importedContracts(pkg *types.Package) contracts {
	var found contracts
	for _, imported := range pkg.Imports() {
		for _, name := range imported.Scope().Names() {
			declaration, ok := imported.Scope().Lookup(name).(*types.TypeName)
			if !ok {
				continue
			}
			if contract, ok := declaration.Type().Underlying().(*types.Interface); ok {
				found = append(found, contract)
			}
		}
	}
	return found
}

func (c contracts) mandate(name declared.Name) bool {
	receiver := name.Receiver()
	if receiver == nil {
		return false
	}
	return slices.ContainsFunc(c, func(contract *types.Interface) bool {
		return declares(contract, name.Ident.Name) && types.Implements(receiver, contract)
	})
}

func declares(contract *types.Interface, method string) bool {
	for each := range contract.Methods() {
		if each.Name() == method {
			return true
		}
	}
	return false
}

func chosen(names []declared.Name, imported contracts, sealed variants) []declared.Name {
	return slices.DeleteFunc(slices.Clone(names), func(name declared.Name) bool {
		return isSentinel(name) || imported.mandate(name) || namesResult(name) || sealed.include(name)
	})
}

func isSentinel(name declared.Name) bool {
	return name.Kind == declared.Var && name.Object != nil && types.Implements(name.Object.Type(), errorInterface())
}

func errorInterface() *types.Interface {
	return types.Universe.Lookup("error").Type().Underlying().(*types.Interface)
}
