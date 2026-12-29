import { compose, over, path, prop, set, view, type Lens } from '../../src/index.js';
import { assertType, type Equals } from './helpers.js';

type Obj = {
  user: {
    name: string;
    data: {
      xablau: number;
    };
  };
  items: number[];
};

const obj: Obj = {
  user: {
    name: 'a',
    data: {
      xablau: 1,
    },
  },
  items: [10, 20, 30],
};

// --- Inferred form: no type arguments at all ---
assertType<Equals<ReturnType<typeof readXablau>, number>>();
function readXablau() {
  return path('user', 'data', 'xablau').get(obj);
}

assertType<Equals<ReturnType<typeof writeXablau>, Obj>>();
function writeXablau() {
  return path('user', 'data', 'xablau').set(42)(obj);
}

// Wrong value type must be rejected, including supertypes like unions or unknown.
// @ts-expect-error 'xablau' is a number, not a string
path('user', 'data', 'xablau').set('nope')(obj);

const unionValue: number | string = 'nope';
// @ts-expect-error number | string is not assignable to number
path('user', 'data', 'xablau').set(unionValue)(obj);

// @ts-expect-error unknown is not assignable to number
path('user', 'data', 'xablau').set<unknown>('nope')(obj);

// Narrow literal subtypes are accepted when assignable to the leaf type.
const narrowValue = 42 as const;
assertType<Equals<ReturnType<typeof writeNarrowXablau>, Obj>>();
function writeNarrowXablau() {
  return path('user', 'data', 'xablau').set(narrowValue)(obj);
}

// Nullable leaf fields accept their full union type.
type WithOptional = { nested: { note: string | null } };
const withOptional: WithOptional = { nested: { note: 'hi' } };
assertType<Equals<ReturnType<typeof writeNullable>, WithOptional>>();
function writeNullable() {
  return path('nested', 'note').set(null)(withOptional);
}

// Missing intermediate or leaf key must be rejected.
// @ts-expect-error 'missing' is not a key of Obj['user']
path('user', 'missing').get(obj);

// Zero keys must be rejected at compile time.
// @ts-expect-error path requires at least one key
path();

// --- Single explicit type argument (v0.x style) must fail loudly ---
// @ts-expect-error supplying only the object type is not allowed
path<Obj>('user', 'data', 'xablau');

// --- Explicit form: object type and keys, produces a concrete composable Lens ---
assertType<Equals<typeof explicitXablau, Lens<Obj, number>>>();
const explicitXablau = path<Obj, 'user', 'data', 'xablau'>('user', 'data', 'xablau');

// @ts-expect-error the explicit form rejects wrong leaf value types
explicitXablau.set('nope');

// @ts-expect-error a key outside the parent type is rejected
path<Obj, 'user', 'nope'>('user', 'nope');

// --- Integration with view, set, over, and compose ---
assertType<Equals<ReturnType<typeof viewXablau>, number>>();
function viewXablau() {
  return view(explicitXablau)(obj);
}

assertType<Equals<ReturnType<typeof setXablau>, Obj>>();
function setXablau() {
  return set(explicitXablau)(9)(obj);
}

assertType<Equals<ReturnType<typeof overXablau>, Obj>>();
function overXablau() {
  return over(explicitXablau)((value) => value + 1)(obj);
}

type Outer = { wrapped: Obj };
assertType<Equals<typeof composed, Lens<Outer, number>>>();
const composed = compose(prop<Outer, 'wrapped'>('wrapped'), explicitXablau);

// --- Arrays inside paths keep their array type ---
assertType<Equals<ReturnType<typeof readItem>, number>>();
function readItem() {
  return path('items', 1).get(obj);
}

assertType<Equals<ReturnType<typeof writeItem>, Obj>>();
function writeItem() {
  return path('items', 1).set(99)(obj);
}

// @ts-expect-error items holds numbers, not strings
path('items', 1).set('nope')(obj);

// --- Symbol keys ---
const tag = Symbol('tag');
const withSym = { nested: { [tag]: true } };

assertType<Equals<ReturnType<typeof readSym>, boolean>>();
function readSym() {
  return path('nested', tag).get(withSym);
}
