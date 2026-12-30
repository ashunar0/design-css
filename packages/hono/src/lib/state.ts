// packages/react/src/lib/state.ts の Hono 用。状態を signal で持つ
import { Fragment, type Child } from "hono/jsx";
import { computed, effect, signal } from "hono/jsx/signal";
import { afterUpdate, read, useOnce, type MaybeSignal } from "zag-hono-jsx/signal";

export { afterUpdate, read, useOnce, type MaybeSignal };

/** イベントのほかは、signal でも渡せる props */
export type MaybeSignalProps<P> = {
  [K in keyof P]: K extends `on${string}` ? P[K] : MaybeSignal<P[K]>;
};

/** MaybeSignalProps の値をまとめて読む */
export const readProps = <P extends object>(props: MaybeSignalProps<P>): P =>
  Object.fromEntries(Object.entries(props).map(([name, value]) => [name, read(value)])) as P;

/** 値を読む関数と、変える関数を返す */
export function useValue<T>(initial: T | (() => T)): [get: () => T, set: (next: T) => void] {
  return useOnce(() => {
    const own = signal(typeof initial === "function" ? (initial as () => T)() : initial);
    return [() => own.value, (next: T) => void (own.value = next)];
  });
}

/** ほかの状態から計算する値。同じ値なら、使っている所は更新されない */
export function useComputed<T>(compute: () => T): () => T {
  const result = computed(compute);
  return () => result.value;
}

/** useComputed と同じ。中身が同じ配列なら、変わっていないと見なす */
export function useComputedList<T>(compute: () => readonly T[]): () => readonly T[] {
  const held = useOnce(() => ({ values: [] as readonly T[] }));
  return useComputed(() => {
    const next = compute();
    const isSame =
      next.length === held.values.length &&
      next.every((value, index) => Object.is(value, held.values[index]));
    return isSame ? held.values : (held.values = next);
  });
}

/** 使う側が持つこともある値（value・defaultValue・onValueChange など）。value が undefined なら、部品が持つ */
export function useControllable<T>(
  value: MaybeSignal<T | undefined>,
  defaultValue: T,
  onChange: (next: T) => void,
): [get: () => T, set: (next: T) => void] {
  const [own, setOwn] = useValue(defaultValue);
  const current = computed(() => read(value) ?? own());
  const latest = computed(() => onChange);
  return [
    () => current.value,
    (next) => {
      if (next === current.peek()) return;
      setOwn(next);
      latest.peek()(next);
    },
  ];
}

/** 値が変わるたびに、画面に反映されたあとで run を呼ぶ。run が返す関数は、次に呼ぶ前と、外すときに呼ぶ */
export function useWatch<T>(source: () => T, run: (value: T) => void | (() => void)) {
  const current = computed(source);
  const latest = computed(() => run);
  effect(() => {
    const value = current.value;
    let cleanup: void | (() => void);
    // effect は、要素が画面に入る前と、属性が変わる前に動くことがある
    const cancel = afterUpdate(() => {
      cleanup = latest.peek()(value);
    });
    return () => {
      cancel();
      cleanup?.();
    };
  });
}

/** 複数の値のどれかが変わるたびに、useWatch と同じように run を 1 回呼ぶ。run の中では、値を読み直す */
export function useWatchAll(sources: () => readonly unknown[], run: () => void | (() => void)) {
  useWatch(useComputedList(sources), () => run());
}

/** 偽から真に変わった回数。開くたびに中身を作り直すときの key に使う */
export function useRiseCount(source: () => boolean): () => number {
  const held = useOnce(() => ({ value: source(), count: 0 }));
  return useComputed(() => {
    const value = source();
    if (value && !held.value) held.count++;
    held.value = value;
    return held.count;
  });
}

/**
 * 要素に渡す属性の値を、状態から計算する。属性をオブジェクトにまとめて返す hooks で使う。
 * JSX に直接書く属性では使わない（変換が computed で包む）
 */
export const useAttribute = <T>(compute: () => T): MaybeSignal<T> => computed(compute);

/**
 * 状態を読む中身（文字や一覧）。変換した部品が使う。中身が変わっても、外側の部品は描き直さない。
 * 文字なら signal のまま渡すので、ここも描き直さない。要素なら、ここだけを描き直す
 */
export function Dynamic({ children }: { children: () => Child }) {
  const content = computed(children);
  const isText = computed(() => typeof (content.value ?? "") !== "object");
  // content をそのまま渡すと、文字から要素に変わったときに、描き直す前に要素が文字に変換される
  const text = computed(() => (isText.value ? content.value : ""));
  return Fragment({
    children: [isText.value ? text : content.value] as never,
  });
}
