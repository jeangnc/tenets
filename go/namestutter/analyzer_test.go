package namestutter

import (
	"testing"

	"golang.org/x/tools/go/analysis"
	"golang.org/x/tools/go/analysis/analysistest"
)

func TestAnalyzer_Run_ReportsSharedPrefixOnlyWhenAMemberNamesAThing(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "prefix")
}

func TestAnalyzer_Run_ReportsSharedTwoWordSuffix(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "suffix")
}

func TestAnalyzer_Run_SkipsVerbLedFunctionsAndTypedConstants(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "exempt")
}

func TestAnalyzer_Run_GroupsMethodsByReceiver(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "receiver")
}

func TestAnalyzer_Run_JudgesSuffixOnTheFullName(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "fullname")
}

func TestNew_RejectsTheRemovedPrefixesSetting(t *testing.T) {
	if _, err := New(map[string]any{"prefixes": []any{"capture"}}); err == nil {
		t.Fatal("New accepted a prefixes setting")
	}
}

func analyzer(t *testing.T, settings map[string]any) *analysis.Analyzer {
	t.Helper()
	plugin, err := New(settings)
	if err != nil {
		t.Fatal(err)
	}
	analyzers, err := plugin.BuildAnalyzers()
	if err != nil {
		t.Fatal(err)
	}
	return analyzers[0]
}

func TestAnalyzer_Run_SkipsValuesOfLocallyDeclaredTypes(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "enumerated")
}

func TestAnalyzer_Run_SkipsSentinelErrorsOfAnyErrorType(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "sentinel")
}

func TestAnalyzer_Run_SkipsMethodsAnImportedInterfaceMandates(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "mandated")
}

func TestAnalyzer_Run_CountsConstructorsAndParameterTypesWithWhatTheyServe(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "merged", "unmerged")
}

func TestAnalyzer_Run_SkipsFunctionsNamedForTheirResult(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "resultnamed")
}

func TestAnalyzer_Run_ReportsFunctionsNotNamedForTheirResult(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "resultreported")
}

func TestAnalyzer_Run_SkipsVariantsOfASealedSum(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "sealed")
}

func TestAnalyzer_Run_ReportsVariantsOfAnInterfaceThatIsNotAMarker(t *testing.T) {
	analysistest.Run(t, analysistest.TestData(), analyzer(t, nil), "unsealed", "emptymarker")
}

func TestAnalyzer_Run_SkipsIgnoredClusters(t *testing.T) {
	settings := map[string]any{"ignore": []any{"Lock", "byMonth"}}
	analysistest.Run(t, analysistest.TestData(), analyzer(t, settings), "ignored")
}
