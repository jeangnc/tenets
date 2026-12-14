package resultreported

import (
	"api"
	"entry"
)

func cardBillRows() []api.CardBill { return nil } // want `identifiers \[cardBillRows, cardLimit, cardOwner\] share prefix "card"; let a "card" type or package carry it`

func cardLimit() int { return 0 }

func cardOwner() string { return "" }

type Users struct{}

func (Users) userByID() api.User { return api.User{} } // want `identifiers \[userByEmail, userByID, userByToken\] share prefix "user"; let a "user" type or package carry it`

func (Users) userByEmail() api.User { return api.User{} }

func (Users) userByToken() api.User { return api.User{} }

func accountStatuses() api.AccountStatus { return api.AccountStatus{} } // want `identifiers \[accountLimit, accountOwner, accountStatuses\] share prefix "account"; let a "account" type or package carry it`

func accountLimit() int { return 0 }

func accountOwner() string { return "" }

func counterpartyEntries() map[string]api.CounterpartyEntry { return nil } // want `identifiers \[counterpartyEntries, counterpartyLimit, counterpartyOwner\] share prefix "counterparty"; let a "counterparty" type or package carry it`

func counterpartyLimit() int { return 0 }

func counterpartyOwner() string { return "" }

type billingPlan struct{} // want `identifiers \[billingOwner, billingParts, billingPlan\] share prefix "billing"; let a "billing" type or package carry it`

func billingParts() entry.Parts { return entry.Parts{} }

func billingOwner() string { return "" }

type entryPlan struct{} // want `identifiers \[entryClaim, entryOwner, entryPlan\] share prefix "entry"; let a "entry" type or package carry it`

func entryClaim(api.EntryClaim) int { return 0 }

func entryOwner() string { return "" }

type LedgerEntry struct{} // want `identifiers \[LedgerEntry, ledgerLimit, ledgerOwner\] share prefix "ledger"; let a "ledger" type or package carry it`

func ledgerEntry() LedgerEntry { return LedgerEntry{} }

func ledgerLimit() int { return 0 }

func ledgerOwner() string { return "" }

type invoiceHeader struct{} // want `identifiers \[invoiceFooter, invoiceHeader, invoiceTotal\] share prefix "invoice"; let a "invoice" type or package carry it`

type invoiceFooter struct{}

type invoiceTotal struct{}
