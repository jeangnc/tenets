package unmerged

type targetLease struct{} // want `identifiers \[targetClock, targetLease, targetOverride\] share prefix "target"; let a "target" type or package carry it`

type targetOverride struct{}

func targetClock() targetLease { return targetLease{} }

type applyPivotUpdateParams struct{} // want `identifiers \[applyPivotRead, applyPivotUpdate, applyPivotUpdateParams\] share prefix "apply"; let a "apply" type or package carry it`

func applyPivotUpdate() {}

func applyPivotRead() {}
