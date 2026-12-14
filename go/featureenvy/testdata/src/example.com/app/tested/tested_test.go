package tested

import (
	"testing"

	"example.com/app/model"
)

func TestBalanceOfAccount(t *testing.T) {
	if balanceOfAccount(model.Account{Balance: 1}) != 1 {
		t.Fatal("balance")
	}
}
