export interface RefObject<T> {
  readonly current: T;
}

export interface MutableRefObject<T> {
  current: T;
}

export interface SharedValue<T> {
  value: T;
}

export interface Signal<T> {
  value: T;
}

export interface Thing {
  a: number;
  b: number;
}

export interface Pending {
  data: undefined;
  isPending: true;
  error: null;
}

export interface Done {
  data: string;
  isPending: false;
  error: null;
}

export type QueryResult = Pending | Done;

export type Variant = { kind: "a"; a: number } | { kind: "b"; b: number };

export declare class Client {
  invalidate(): void;
  reset(): void;
}

export declare function useThing(): Thing;
export declare function useMaybeThing(): Thing | null;
export declare function useQueryResult(): QueryResult;
export declare function useVariant(): Variant;
export declare function useRef<T>(value: T): RefObject<T>;
export declare function useOwnRef(): RefObject<number>;
export declare function useSignal(): Signal<number>;
export declare function useList(): number[];
export declare function usePair(): [number, string];
export declare function useAction(): (() => void) & Thing;
export declare function useClient(): Client;
export declare function useUntyped(): any;
