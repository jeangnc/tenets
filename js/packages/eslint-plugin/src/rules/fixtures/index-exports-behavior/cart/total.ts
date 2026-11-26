export type Line = { price: number };

export function total(lines: Line[]): number {
  return lines.reduce((sum, line) => sum + line.price, 0);
}

export function useTotal(lines: Line[]): number {
  return total(lines);
}

export class Cart {
  lines: Line[] = [];
}
