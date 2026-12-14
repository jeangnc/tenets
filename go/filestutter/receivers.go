package filestutter

import (
	"go/ast"
	"path/filepath"
	"slices"

	"github.com/jeangnc/tenets/go/internal/declared"
)

func unbound(dir string, names []string, loaded map[string]*ast.File) []string {
	inside := make(map[string]bool)
	for _, name := range names {
		for _, declaredType := range typesIn(loaded[filepath.Join(dir, name)]) {
			inside[declaredType] = true
		}
	}
	return slices.DeleteFunc(slices.Clone(names), func(name string) bool {
		return slices.ContainsFunc(receiversIn(loaded[filepath.Join(dir, name)]), func(receiver string) bool {
			return !inside[receiver]
		})
	})
}

func typesIn(file *ast.File) []string {
	if file == nil {
		return nil
	}
	var found []string
	for _, declaration := range file.Decls {
		generic, ok := declaration.(*ast.GenDecl)
		if !ok {
			continue
		}
		for _, spec := range generic.Specs {
			if typed, ok := spec.(*ast.TypeSpec); ok {
				found = append(found, typed.Name.Name)
			}
		}
	}
	return found
}

func receiversIn(file *ast.File) []string {
	if file == nil {
		return nil
	}
	var found []string
	for _, declaration := range file.Decls {
		if function, ok := declaration.(*ast.FuncDecl); ok && function.Recv != nil {
			found = append(found, declared.ReceiverName(function))
		}
	}
	return found
}
