export const STATUS_LABELS = { open: "Open", paid: "Paid" } as const;

export const STATUSES = ["open", "paid"];

export enum Status {
  Open,
  Paid,
}

export const LIMIT = 10;
