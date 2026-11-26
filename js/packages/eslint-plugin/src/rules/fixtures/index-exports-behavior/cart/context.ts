type Context<Value> = {
  Provider: (props: { value: Value }) => null;
  Consumer: (props: { children: (value: Value) => null }) => null;
};

export declare const CartContext: Context<number>;

export const format = {
  money: (cents: number) => `${cents}`,
  nested: { percent: (ratio: number) => `${ratio}` },
};

export const mixed = { money: (cents: number) => `${cents}`, currency: "USD" };

export const maybeTotal =
  Math.random() > 0.5 ? (cents: number) => cents : (cents: number) => -cents;
export declare const loose: any;
export declare const looseMember: { run: () => void; anything: any };
