package sentinel

import (
	"errors"
	"io/fs"
)

var (
	ErrAccountRequired = errors.New("account required")
	ErrSplitEmpty      = errors.New("split empty")
	ErrSplitOverflow   = errors.New("split overflow")
	ErrSplitUnbalanced = errors.New("split unbalanced")

	ErrPauseNotAllowedInSchedule  = errors.New("pause not allowed")
	ErrResumeNotAllowedInSchedule = errors.New("resume not allowed")
	ErrSkipNotAllowedInSchedule   = errors.New("skip not allowed")
)

var (
	ErrLedgerMissing = &fs.PathError{Op: "open"}
	ErrLedgerLocked  = &fs.PathError{Op: "lock"}
	ErrLedgerStale   = &fs.PathError{Op: "read"}
)

var (
	errLabelEmpty = "label empty" // want `identifiers \[errLabelEmpty, errLabelLong, errLabelShort\] share prefix "label"; let a "label" type or package carry it`
	errLabelLong  = "label long"
	errLabelShort = "label short"
)

func accountBalance() {}
func accountOwner()   {}
