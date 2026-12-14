package namestutter

import (
	"slices"

	"github.com/jeangnc/tenets/go/internal/declared"
)

func merged(names []declared.Name) []declared.Name {
	return slices.DeleteFunc(slices.Clone(names), func(name declared.Name) bool {
		return constructs(name, names) || parameterizes(name, names)
	})
}

func constructs(name declared.Name, names []declared.Name) bool {
	constructed := name.Constructed()
	if name.Kind != declared.Func || constructed == nil {
		return false
	}
	return slices.ContainsFunc(names, func(owner declared.Name) bool {
		return owner.Object == constructed.Obj() && containsRun(words(name), words(owner))
	})
}

func parameterizes(name declared.Name, names []declared.Name) bool {
	if name.Kind != declared.Type {
		return false
	}
	return slices.ContainsFunc(names, func(function declared.Name) bool {
		return function.Kind == declared.Func && extends(words(name), words(function)) && function.Takes(name.Object)
	})
}

func words(name declared.Name) []string {
	return lowerWords(name.Ident.Name)
}

func containsRun(whole, run []string) bool {
	for start := 0; start+len(run) <= len(whole); start++ {
		if slices.Equal(whole[start:start+len(run)], run) {
			return true
		}
	}
	return false
}

func extends(whole, base []string) bool {
	return len(whole) > len(base) && slices.Equal(whole[:len(base)], base)
}
