import { describe, expect, it } from 'vitest';
import { compose, over, path, prop, set, view } from '../src/index.js';

type Obj = {
  user: {
    name: string;
    data: {
      xablau: number;
      keep: boolean;
    };
  };
  other: string;
};

const makeObj = (): Obj => ({
  user: {
    name: 'Len',
    data: {
      xablau: 1,
      keep: true,
    },
  },
  other: 'ok',
});

describe('path', () => {
  it('reads and writes a single-key path', () => {
    const source = { name: 'Len', age: 20 };

    expect(path('name').get(source)).toBe('Len');
    expect(path('name').set('Leon')(source)).toEqual({ name: 'Leon', age: 20 });
    expect(source).toEqual({ name: 'Len', age: 20 });
  });

  it('reads and writes a two-key path preserving siblings', () => {
    const source = { user: { name: 'Len', age: 20 }, active: true };

    expect(path('user', 'name').get(source)).toBe('Len');
    expect(path('user', 'name').set('Leon')(source)).toEqual({
      user: { name: 'Leon', age: 20 },
      active: true,
    });
    expect(source).toEqual({ user: { name: 'Len', age: 20 }, active: true });
  });

  it('reads and writes a three-key path preserving siblings at every level', () => {
    const source = makeObj();
    const lens = path<Obj, 'user', 'data', 'xablau'>('user', 'data', 'xablau');

    expect(lens.get(source)).toBe(1);
    expect(lens.set(42)(source)).toEqual({
      user: { name: 'Len', data: { xablau: 42, keep: true } },
      other: 'ok',
    });
    expect(source).toEqual(makeObj());
  });

  it('handles seven keys accurately', () => {
    type Deep7 = { a: { b: { c: { d: { e: { f: { g: number; kf: string }; ke: string } } } } } };
    const source: Deep7 = { a: { b: { c: { d: { e: { f: { g: 1, kf: 'f' }, ke: 'e' } } } } } };
    const lens = path('a', 'b', 'c', 'd', 'e', 'f', 'g');

    expect(lens.get(source)).toBe(1);
    expect(lens.set(9)(source)).toEqual({
      a: { b: { c: { d: { e: { f: { g: 9, kf: 'f' }, ke: 'e' } } } } },
    });
    expect(source.a.b.c.d.e.f.g).toBe(1);
  });

  it('handles paths longer than seven keys at runtime via the inferred form', () => {
    const source = {
      a: { b: { c: { d: { e: { f: { g: { h: 1 } } } } } } },
    };
    const lens = path('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h');

    expect(lens.get(source)).toBe(1);
    expect(lens.set(7)(source)).toEqual({
      a: { b: { c: { d: { e: { f: { g: { h: 7 } } } } } } },
    });
  });

  it('throws a TypeError immediately when called with no keys', () => {
    const pathAny = path as unknown as () => unknown;

    expect(() => pathAny()).toThrow(TypeError);
    expect(() => pathAny()).toThrow(/at least one key/i);
  });

  it('writes to frozen objects at every level without throwing', () => {
    const source: { readonly user: { readonly data: { readonly xablau: number } } } = Object.freeze(
      {
        user: Object.freeze({
          data: Object.freeze({ xablau: 1 }),
        }),
      },
    );

    expect(path('user', 'data', 'xablau').set(9)(source)).toEqual({
      user: { data: { xablau: 9 } },
    });
  });

  it('focuses symbol keys in nested paths', () => {
    const outer = Symbol('outer');
    const inner = Symbol('inner');
    const source = { [outer]: { [inner]: 'a', keep: 1 } };

    expect(path(outer, inner).get(source)).toBe('a');
    expect(path(outer, inner).set('b')(source)).toEqual({
      [outer]: { [inner]: 'b', keep: 1 },
    });
  });

  it('keeps __proto__ writes as own properties without polluting Object.prototype', () => {
    const protoLens = path('nested', '__proto__' as never) as unknown as {
      set: (value: unknown) => (data: object) => { nested: Record<string, unknown> };
    };
    const result = protoLens.set({ polluted: 1 })({ nested: { x: 1 } });

    expect(Object.prototype.hasOwnProperty.call(result.nested, '__proto__')).toBe(true);
    expect(result.nested['__proto__']).toEqual({ polluted: 1 });
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });
});

describe('path on arrays', () => {
  it('reads and writes a nested array element while keeping it an array', () => {
    const source = { items: [10, 20, 30], label: 'nums' };
    const result = path('items', 1).set(99)(source);

    expect(path('items', 1).get(source)).toBe(20);
    expect(Array.isArray(result.items)).toBe(true);
    expect(result).toEqual({ items: [10, 99, 30], label: 'nums' });
    expect(source.items).toEqual([10, 20, 30]);
  });

  it('preserves array instances inside deeper paths', () => {
    const source = [{ scores: [1, 2] }, { scores: [3, 4] }];
    const result = path(1, 'scores', 0).set(30)(source);

    expect(Array.isArray(result)).toBe(true);
    expect(Array.isArray(result[1]?.scores)).toBe(true);
    expect(result).toEqual([{ scores: [1, 2] }, { scores: [30, 4] }]);
    expect(source).toEqual([{ scores: [1, 2] }, { scores: [3, 4] }]);
  });
});

describe('path on class instances', () => {
  class Wallet {
    constructor(public money: number) {}
    describe(): string {
      return `$${this.money}`;
    }
  }

  class Person {
    constructor(
      public name: string,
      public wallet: Wallet,
    ) {}
    greet(): string {
      return `hi ${this.name}`;
    }
  }

  it('preserves prototypes at both root and intermediate levels', () => {
    const source = new Person('Iago', new Wallet(10));
    const result = path('wallet', 'money').set(50)(source);

    expect(result).toBeInstanceOf(Person);
    expect(result.wallet).toBeInstanceOf(Wallet);
    expect(result.greet()).toBe('hi Iago');
    expect(result.wallet.describe()).toBe('$50');
    expect(source.wallet.money).toBe(10);
  });
});

describe('path on nullish values', () => {
  it('throws TypeError when setting through a null or undefined root', () => {
    const lens = path<Obj, 'user', 'data', 'xablau'>('user', 'data', 'xablau');

    expect(() => lens.set(1)(null as unknown as Obj)).toThrow(TypeError);
    expect(() => lens.set(1)(undefined as unknown as Obj)).toThrow(TypeError);
  });

  it('throws TypeError when setting through a null or undefined intermediate', () => {
    const lens = path<Obj, 'user', 'data', 'xablau'>('user', 'data', 'xablau');
    const broken = { user: { name: 'Len', data: null } } as unknown as Obj;

    expect(() => lens.set(1)(broken)).toThrow(TypeError);
  });
});

describe('path integration and lens laws', () => {
  const source = makeObj();
  const xablauLens = path<Obj, 'user', 'data', 'xablau'>('user', 'data', 'xablau');

  it('works with view, set, over, and compose', () => {
    expect(view(xablauLens)(source)).toBe(1);
    expect(set(xablauLens)(5)(source).user.data.xablau).toBe(5);
    expect(over(xablauLens)((n) => n * 10)(source).user.data.xablau).toBe(10);

    type Outer = { wrapped: Obj };
    const nested = compose(prop<Outer, 'wrapped'>('wrapped'), xablauLens);
    expect(nested.get({ wrapped: source })).toBe(1);
    expect(nested.set(9)({ wrapped: source }).wrapped.user.data.xablau).toBe(9);
  });

  it('satisfies set-get, get-set, and set-set laws', () => {
    expect(xablauLens.get(xablauLens.set(42)(source))).toBe(42);
    expect(xablauLens.set(xablauLens.get(source))(source)).toEqual(source);
    expect(xablauLens.set(2)(xablauLens.set(1)(source))).toEqual(xablauLens.set(2)(source));
  });
});
