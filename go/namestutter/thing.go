package namestutter

import (
	"strings"

	"github.com/jeangnc/tenets/go/internal/declared"
	"github.com/jeangnc/tenets/go/internal/split"
)

func (c cluster) namesThing() bool {
	if c.affix.direction == suffix {
		return true
	}
	for _, member := range c.members {
		if namesThing(member, c.affix.display) {
			return true
		}
	}
	return false
}

func namesThing(name declared.Name, word string) bool {
	switch name.Kind {
	case declared.Func, declared.Method:
		returned := name.Returned()
		return returned != nil && ledBy(returned.Obj().Name(), word)
	}
	return true
}

func ledBy(name, word string) bool {
	return singular(split.Words(name)[0]) == singular(word)
}

func singular(word string) string {
	return strings.TrimSuffix(strings.ToLower(word), "s")
}
