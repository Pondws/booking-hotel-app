/**
 * Same keys as the English dictionary, every leaf a string: a Thai file typed with this fails typecheck
 * when it misses or adds a key.
 */
export type Translation<T> = {
  [K in keyof T]: T[K] extends string ? string : Translation<T[K]>;
};
