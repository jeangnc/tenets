declare const destinationTypes: unique symbol;

interface Destination {
  readonly id: string;
  receive(): void;
  parse(): void;
  [destinationTypes]?: readonly [string, number];
}

export declare const destination: Destination;

export {};
