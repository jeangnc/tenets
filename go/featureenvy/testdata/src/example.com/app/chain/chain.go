package chain

import "example.com/app/nested"

type Wrapper struct {
	Name   string
	Holder nested.Holder
}
