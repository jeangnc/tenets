export interface RecurrenceRule {
  readonly id: number;
}

export const recurrenceRule = (): RecurrenceRule => ({ id: 1 });
