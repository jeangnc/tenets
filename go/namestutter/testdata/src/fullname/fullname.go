package fullname

func newFooBar() {} // want `identifiers \[loadFooBar, makeFooBar, newFooBar\] share suffix "fooBar"; let a "fooBar" type or package carry it`

func makeFooBar() {}

func loadFooBar() {}

func newBazQux() {}

func makeBazQux() {}

func loadBazQuux() {}

func newThing() {}

func makeThing() {}

func loadThing() {}
