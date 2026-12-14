package namestutter

import (
	"go/types"
	"slices"
	"strings"

	"github.com/jeangnc/tenets/go/internal/declared"
	"github.com/jeangnc/tenets/go/internal/split"
)

func namesResult(name declared.Name) bool {
	if name.Kind != declared.Func && name.Kind != declared.Method {
		return false
	}
	returned := name.Returned()
	if returned == nil || returned.Obj().Pkg() == nil || returned.Obj().Pkg() == name.Object.Pkg() {
		return false
	}
	return slices.ContainsFunc(resultNames(returned.Obj(), name.Listed()), func(candidate []string) bool {
		return slices.Equal(candidate, words(name))
	})
}

func resultNames(result *types.TypeName, listed bool) [][]string {
	bare := lowerWords(result.Name())
	qualified := slices.Concat(lowerWords(result.Pkg().Name()), bare)
	names := [][]string{bare, qualified}
	if listed {
		names = append(names, pluralized(bare), pluralized(qualified))
	}
	return names
}

func pluralized(name []string) []string {
	last := name[len(name)-1]
	plural := last + "s"
	switch {
	case strings.HasSuffix(last, "s"), strings.HasSuffix(last, "x"), strings.HasSuffix(last, "z"), strings.HasSuffix(last, "ch"), strings.HasSuffix(last, "sh"):
		plural = last + "es"
	case len(last) > 1 && strings.HasSuffix(last, "y") && !strings.ContainsAny(last[len(last)-2:len(last)-1], "aeiou"):
		plural = strings.TrimSuffix(last, "y") + "ies"
	}
	return append(slices.Clone(name[:len(name)-1]), plural)
}

func lowerWords(identifier string) []string {
	parts := split.Words(identifier)
	for i, part := range parts {
		parts[i] = strings.ToLower(part)
	}
	return parts
}
