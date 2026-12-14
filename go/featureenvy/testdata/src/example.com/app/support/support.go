package support // want package:"example.com/app/model testing"

import (
	"testing"

	"example.com/app/model"
)

func Fail(t testing.TB) {
	t.Helper()
}

func balanceOfAccount(account model.Account) int {
	return account.Balance
}
