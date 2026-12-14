package emptymarker

type anything interface{}

type eventOpened struct{} // want `identifiers \[eventClosed, eventOpened, eventPaused\] share prefix "event"; let a "event" type or package carry it`

type eventClosed struct{}

type eventPaused struct{}
