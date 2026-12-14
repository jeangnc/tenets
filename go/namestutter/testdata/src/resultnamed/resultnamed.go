package resultnamed

import (
	"api"
	"entry"
	"split"
)

func cardBill() api.CardBill { return api.CardBill{} }

func cardBills() []*api.CardBill { return nil }

func cardLimit() int { return 0 }

func cardOwner() string { return "" }

type entryPlan struct{}

func entryParts() entry.Parts { return entry.Parts{} }

func entryClaims() []api.EntryClaim { return nil }

func entryOwner() string { return "" }

func accountStatuses() []api.AccountStatus { return nil }

func accountLimit() int { return 0 }

func accountOwner() string { return "" }

func counterpartyEntries() []api.CounterpartyEntry { return nil }

func counterpartyLimit() int { return 0 }

func counterpartyOwner() string { return "" }

type splitPlan struct{}

func splitInputs() []split.Input { return nil }

func splitOwner() string { return "" }

type Store struct{}

func (Store) CardBill() api.CardBill { return api.CardBill{} }

func (Store) CardLimit() int { return 0 }

func (Store) CardOwner() string { return "" }
