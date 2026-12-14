package contract

type Server interface {
	ScheduleRows()
	ScheduleChain()
	ScheduleSpan()
}
