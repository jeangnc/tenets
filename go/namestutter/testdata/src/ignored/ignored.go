package ignored

type lockRecovery struct{}
type lockSessionFamily struct{}
type lockDeviceUser struct{}

func sumByMonth()         {}
func spendByMonth()       {}
func OutstandingByMonth() {}

func targetLease() {} // want `identifiers \[targetLease, targetOverride, targetPeriod\] share prefix "target"; let a "target" type or package carry it`

type targetOverride struct{}

func targetPeriod() {}
