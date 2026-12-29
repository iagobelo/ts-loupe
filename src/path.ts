import compose from './compose.js';
import type { Lens } from './lens.js';
import prop, { type HasKey } from './prop.js';

/**
 * Structures that can be traversed along the key path `P`, optionally
 * constraining the leaf value at the end of the path to `V`.
 */
export type HasPath<
  P extends readonly [PropertyKey, ...PropertyKey[]],
  V = unknown,
> = P extends readonly [infer K extends PropertyKey]
  ? HasKey<K, V>
  : P extends readonly [
        infer K extends PropertyKey,
        ...infer Rest extends readonly [PropertyKey, ...PropertyKey[]],
      ]
    ? HasKey<K, HasPath<Rest, V>>
    : never;

/**
 * The type that the key path `P` focuses inside `O`.
 */
export type PathFocus<O, P extends readonly PropertyKey[]> = P extends readonly [
  infer K extends PropertyKey,
  ...infer Rest extends readonly PropertyKey[],
]
  ? K extends keyof O
    ? PathFocus<O[K], Rest>
    : never
  : O;

/**
 * A lens focused on the nested key path `P` whose root object type is inferred
 * where it is applied, so `path('user', 'data', 'xablau')` needs no type
 * arguments at all.
 */
export interface PathLens<P extends readonly [PropertyKey, ...PropertyKey[]]> {
  get<O extends HasPath<P>>(data: O): PathFocus<O, P>;
  set<V>(
    value: V,
  ): <O extends HasPath<P>>(data: O & ([V] extends [PathFocus<O, P>] ? unknown : never)) => O;
}

/**
 * Creates a lens focused on a nested path of properties.
 *
 * Two forms are available. Passing no type arguments infers the object type at
 * the point of use. Passing the object type and each key (up to seven keys)
 * produces a concrete {@link Lens}, which is the form {@link compose},
 * {@link view}, {@link set}, and {@link over} expect.
 */
export interface LensPath {
  <O, K1 extends keyof O>(k1: K1): Lens<O, O[K1]>;
  <O, K1 extends keyof O, K2 extends keyof O[K1]>(k1: K1, k2: K2): Lens<O, O[K1][K2]>;
  <O, K1 extends keyof O, K2 extends keyof O[K1], K3 extends keyof O[K1][K2]>(
    k1: K1,
    k2: K2,
    k3: K3,
  ): Lens<O, O[K1][K2][K3]>;
  <
    O,
    K1 extends keyof O,
    K2 extends keyof O[K1],
    K3 extends keyof O[K1][K2],
    K4 extends keyof O[K1][K2][K3],
  >(
    k1: K1,
    k2: K2,
    k3: K3,
    k4: K4,
  ): Lens<O, O[K1][K2][K3][K4]>;
  <
    O,
    K1 extends keyof O,
    K2 extends keyof O[K1],
    K3 extends keyof O[K1][K2],
    K4 extends keyof O[K1][K2][K3],
    K5 extends keyof O[K1][K2][K3][K4],
  >(
    k1: K1,
    k2: K2,
    k3: K3,
    k4: K4,
    k5: K5,
  ): Lens<O, O[K1][K2][K3][K4][K5]>;
  <
    O,
    K1 extends keyof O,
    K2 extends keyof O[K1],
    K3 extends keyof O[K1][K2],
    K4 extends keyof O[K1][K2][K3],
    K5 extends keyof O[K1][K2][K3][K4],
    K6 extends keyof O[K1][K2][K3][K4][K5],
  >(
    k1: K1,
    k2: K2,
    k3: K3,
    k4: K4,
    k5: K5,
    k6: K6,
  ): Lens<O, O[K1][K2][K3][K4][K5][K6]>;
  <
    O,
    K1 extends keyof O,
    K2 extends keyof O[K1],
    K3 extends keyof O[K1][K2],
    K4 extends keyof O[K1][K2][K3],
    K5 extends keyof O[K1][K2][K3][K4],
    K6 extends keyof O[K1][K2][K3][K4][K5],
    K7 extends keyof O[K1][K2][K3][K4][K5][K6],
  >(
    k1: K1,
    k2: K2,
    k3: K3,
    k4: K4,
    k5: K5,
    k6: K6,
    k7: K7,
  ): Lens<O, O[K1][K2][K3][K4][K5][K6][K7]>;
  <const P extends readonly [PropertyKey, ...PropertyKey[]]>(...keys: P): PathLens<P>;
}

const path = ((...keys: PropertyKey[]) => {
  if (keys.length === 0) {
    throw new TypeError('path() requires at least one key.');
  }

  return compose(...(keys.map((key) => prop(key)) as [Lens<unknown, unknown>]));
}) as LensPath;

export default path;
