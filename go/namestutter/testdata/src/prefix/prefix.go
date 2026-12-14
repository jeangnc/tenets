package prefix

import "iter"

type targetLease struct{} // want `identifiers \[targetLease, targetOverride, targetPeriod\] share prefix "target"; let a "target" type or package carry it`

type targetOverride struct{}

func targetPeriod() {}

type Target struct{}

type Credit struct{}

func creditBalance() {} // want `identifiers \[creditBalance, creditCeiling, creditLimit\] share prefix "credit"; let a "credit" type or package carry it`

func creditLimit() {}

func creditCeiling() map[string][]*Credit { return nil }

type Billings struct{}

func billingCycle() {} // want `identifiers \[billingCycle, billingDay, billingWindow\] share prefix "billing"; let a "billing" type or package carry it`

func billingDay() {}

func billingWindow() iter.Seq2[int, Billings] { return nil }

type Ledger struct{}

func lockAccount() Ledger { return Ledger{} }

func lockPayee() Ledger { return Ledger{} }

func lockEntry() Ledger { return Ledger{} }

func reviewTarget() Target { return Target{} }

func reviewCredit() {}

func reviewBilling() {}
