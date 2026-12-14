package sealed

type node interface{ sealed() }

type nodeAdd struct{}

type nodeSub struct{}

type nodeMul struct{}

func (nodeAdd) sealed() {}

func (nodeSub) sealed() {}

func (*nodeMul) sealed() {}

type token interface {
	opened()
	closed()
}

type tokenWord struct{}

type tokenSpace struct{}

type tokenPunct struct{}

func (tokenWord) opened()  {}
func (tokenWord) closed()  {}
func (tokenSpace) opened() {}
func (tokenSpace) closed() {}
func (tokenPunct) opened() {}
func (tokenPunct) closed() {}
