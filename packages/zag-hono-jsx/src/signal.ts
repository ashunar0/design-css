// signal を扱う小さな関数。Zag.js は読み込まない
import { signal, untracked, type ReadonlySignal } from "hono/jsx/signal";

/** 使う側が渡す値。値でも signal でもよい */
export type MaybeSignal<T> = T | ReadonlySignal<T>;

export const isSignal = (value: unknown): value is ReadonlySignal<unknown> =>
  typeof value === "object" && value !== null && "peek" in value;

/** MaybeSignal の値を読む。computed の中と部品の本体で読むと、変化を追う */
export const read = <T>(value: MaybeSignal<T>): T =>
  isSignal(value) ? (value.value as T) : (value as T);

/** 最初に 1 回だけ作り、描き直しても同じものを返す */
export function useOnce<T>(create: () => T): T {
  const held = signal<{ made?: { value: T } }>({}).peek();
  return (held.made ??= { value: untracked(create) }).value;
}

/** 画面の更新が終わってから呼ぶ。返す関数で取り消す */
export function afterUpdate(run: () => void): () => void {
  let isActive = true;
  queueMicrotask(() => {
    if (isActive) run();
  });
  return () => {
    isActive = false;
  };
}
