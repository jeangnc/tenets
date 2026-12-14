package namestutter

import (
	"go/types"
	"slices"

	"github.com/jeangnc/tenets/go/internal/declared"
)

func withoutSentinels(names []declared.Name) []declared.Name {
	return slices.DeleteFunc(slices.Clone(names), isSentinel)
}

func isSentinel(name declared.Name) bool {
	return name.Kind == declared.Var && name.Object != nil && types.Implements(name.Object.Type(), errorInterface())
}

func errorInterface() *types.Interface {
	return types.Universe.Lookup("error").Type().Underlying().(*types.Interface)
}
