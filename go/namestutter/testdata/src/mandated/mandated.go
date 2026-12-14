package mandated

import "contract"

type Schedule struct{}

type Handler struct{}

var _ contract.Server = Handler{}

func (Handler) ScheduleRows() {}

func (Handler) ScheduleChain() {}

func (Handler) ScheduleSpan() {}

func (Handler) ScheduleOther() Schedule { return Schedule{} }

type Partial struct{}

func (Partial) ScheduleRows() {} // want `identifiers \[ScheduleChain, ScheduleExtra, ScheduleRows\] share prefix "schedule"; let a "schedule" type or package carry it`

func (Partial) ScheduleChain() {}

func (Partial) ScheduleExtra() Schedule { return Schedule{} }

type localServer interface {
	SeriesRows()
	SeriesChain()
	SeriesSpan()
}

type Own struct{}

var _ localServer = Own{}

func (Own) SeriesRows() {} // want `identifiers \[SeriesChain, SeriesOther, SeriesRows, SeriesSpan\] share prefix "series"; let a "series" type or package carry it`

func (Own) SeriesChain() {}

func (Own) SeriesSpan() {}

func (Own) SeriesOther() Series { return Series{} }

type Series struct{}
