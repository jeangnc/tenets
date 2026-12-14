package namestutter

import (
	"cmp"
	"fmt"
	"slices"
	"strings"

	"github.com/golangci/plugin-module-register/register"
	"golang.org/x/tools/go/analysis"

	"github.com/jeangnc/tenets/go/internal/declared"
	"github.com/jeangnc/tenets/go/internal/split"
)

const (
	prefix = "prefix"
	suffix = "suffix"
)

const (
	minimumClusterSize = 3
	minimumAffixLength = 3
	suffixWords        = 2
)

func init() {
	register.Plugin("namestutter", New)
}

type settings struct {
	Ignore []string `json:"ignore"`
}

type plugin struct {
	ignored map[string]bool
}

type affix struct {
	direction string
	display   string
}

type cluster struct {
	affix   affix
	members []declared.Name
}

func New(raw any) (register.LinterPlugin, error) {
	decoded, err := register.DecodeSettings[settings](raw)
	if err != nil {
		return nil, err
	}
	return &plugin{ignored: lowered(decoded.Ignore)}, nil
}

func (p *plugin) BuildAnalyzers() ([]*analysis.Analyzer, error) {
	return []*analysis.Analyzer{{
		Name: "namestutter",
		Doc:  "find sibling identifiers that repeat a leading word or trailing words",
		Run:  p.run,
	}}, nil
}

func (p *plugin) GetLoadMode() string {
	return register.LoadModeTypesInfo
}

func (p *plugin) run(pass *analysis.Pass) (any, error) {
	imported := importedContracts(pass.Pkg)
	sealed := sealedVariants(pass)
	for _, siblings := range declared.Siblings(pass) {
		for _, cluster := range p.clusters(chosen(merged(siblings), imported, sealed)) {
			report(pass, cluster)
		}
	}
	return nil, nil
}

func (p *plugin) clusters(siblings []declared.Name) []cluster {
	byAffix := make(map[affix][]declared.Name)
	var order []affix
	for _, name := range siblings {
		if name.Enumerated {
			continue
		}
		for _, found := range affixes(name.Ident.Name) {
			if _, seen := byAffix[found]; !seen {
				order = append(order, found)
			}
			byAffix[found] = append(byAffix[found], name)
		}
	}
	var clusters []cluster
	for _, found := range order {
		candidate := cluster{affix: found, members: byAffix[found]}
		if len(candidate.members) >= minimumClusterSize && !p.ignored[strings.ToLower(found.display)] && candidate.namesThing() {
			clusters = append(clusters, candidate)
		}
	}
	return clusters
}

func affixes(name string) []affix {
	words := split.Words(name)
	var found []affix
	if len(words) > 1 && len(words[0]) >= minimumAffixLength {
		found = append(found, affix{direction: prefix, display: strings.ToLower(words[0])})
	}
	if len(words) > suffixWords {
		found = append(found, affix{direction: suffix, display: camel(words[len(words)-suffixWords:])})
	}
	return found
}

func camel(words []string) string {
	var builder strings.Builder
	builder.WriteString(strings.ToLower(words[0]))
	for _, word := range words[1:] {
		builder.WriteString(strings.ToUpper(word[:1]) + word[1:])
	}
	return builder.String()
}

func report(pass *analysis.Pass, found cluster) {
	first := slices.MinFunc(found.members, func(a, b declared.Name) int { return cmp.Compare(a.Ident.Pos(), b.Ident.Pos()) })
	names := make([]string, 0, len(found.members))
	for _, each := range found.members {
		names = append(names, each.Ident.Name)
	}
	slices.Sort(names)
	message := fmt.Sprintf("identifiers [%s] share %s %q; let a %q type or package carry it",
		strings.Join(names, ", "), found.affix.direction, found.affix.display, found.affix.display)
	pass.Reportf(first.Ident.Pos(), "%s", message)
}

func lowered(words []string) map[string]bool {
	set := make(map[string]bool, len(words))
	for _, word := range words {
		set[strings.ToLower(word)] = true
	}
	return set
}
