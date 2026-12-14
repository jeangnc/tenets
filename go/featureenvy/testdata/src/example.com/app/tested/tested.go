package tested // want package:"example.com/app/model"

import "example.com/app/model"

func balanceOfAccount(account model.Account) int { // want "balanceOfAccount reads model.Account and no other type it could own; make it a method of model.Account"
	return account.Balance
}
