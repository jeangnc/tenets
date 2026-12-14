package unsealed

type shape interface{ Area() }

type shapeCircle struct{} // want `identifiers \[shapeCircle, shapeSquare, shapeTriangle\] share prefix "shape"; let a "shape" type or package carry it`

type shapeSquare struct{}

type shapeTriangle struct{}

func (shapeCircle) Area()   {}
func (shapeSquare) Area()   {}
func (shapeTriangle) Area() {}

type loader interface{ load() error }

type sourceFile struct{} // want `identifiers \[sourceFile, sourceHTTP, sourceMemory\] share prefix "source"; let a "source" type or package carry it`

type sourceHTTP struct{}

type sourceMemory struct{}

func (sourceFile) load() error   { return nil }
func (sourceHTTP) load() error   { return nil }
func (sourceMemory) load() error { return nil }

type resettable interface{ reset() }

type cacheLocal struct{ hits int } // want `identifiers \[cacheLocal, cacheRemote, cacheShared\] share prefix "cache"; let a "cache" type or package carry it`

type cacheShared struct{}

type cacheRemote struct{}

func (c *cacheLocal) reset() { c.hits = 0 }
func (cacheShared) reset()   {}
func (cacheRemote) reset()   {}
