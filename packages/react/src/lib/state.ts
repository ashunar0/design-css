"use client";

import { useLayoutEffect, useState } from "react";

// 部品が持つ状態。Hono 用は packages/hono/src/lib/state.ts で、signal を使う。
// 状態は、値ではなく「読む関数」で受け渡す。React では、描画したときの値を返すだけの関数。
// Hono では、読んだ場所だけが更新されるので、部品を描き直さずに済む

/** 使う側が渡す値。Hono 版では、signal をそのまま渡すこともできる */
export type MaybeSignal<T> = T;

/** MaybeSignal の値を読む */
export const read = <T>(value: MaybeSignal<T>): T => value;

/** イベントのほかは、signal でも渡せる props */
export type MaybeSignalProps<P> = P;

/** MaybeSignalProps の値をまとめて読む */
export const readProps = <P extends object>(props: MaybeSignalProps<P>): P => props;

/** useState と同じ。値の代わりに、値を読む関数を返す */
export function useValue<T>(initial: T | (() => T)): [get: () => T, set: (next: T) => void] {
  const [value, setValue] = useState(initial);
  return [() => value, setValue];
}

/** ほかの状態から計算する値 */
export function useComputed<T>(compute: () => T): () => T {
  const value = compute();
  return () => value;
}

/** useComputed と同じ。中身が同じ配列なら、変わっていないと見なす */
export const useComputedList: <T>(compute: () => readonly T[]) => () => readonly T[] = useComputed;

/** 使う側が持つこともある値（value・defaultValue・onValueChange など）。value が undefined なら、部品が持つ */
export function useControllable<T>(
  value: MaybeSignal<T | undefined>,
  defaultValue: T,
  onChange: (next: T) => void,
): [get: () => T, set: (next: T) => void] {
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  return [
    () => current,
    (next) => {
      if (next === current) return;
      setOwn(next);
      onChange(next);
    },
  ];
}

/** 値が変わるたびに、画面に反映されたあとで run を呼ぶ。run が返す関数は、次に呼ぶ前と、外すときに呼ぶ */
export function useWatch<T>(source: () => T, run: (value: T) => void | (() => void)) {
  const value = source();
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- 値が変わったときだけ呼ぶ
  useLayoutEffect(() => run(value), [value]);
}

/** 複数の値のどれかが変わるたびに、useWatch と同じように run を 1 回呼ぶ。run の中では、値を読み直す */
export function useWatchAll(sources: () => readonly unknown[], run: () => void | (() => void)) {
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- sources の値が変わったときだけ呼ぶ
  useLayoutEffect(run, sources());
}

/** 偽から真に変わった回数。開くたびに中身を作り直すときの key に使う */
export function useRiseCount(source: () => boolean): () => number {
  const value = source();
  const [previous, setPrevious] = useState({ value, count: 0 });
  // Hono と同じく、変わった描画から新しい回数を返す
  const current =
    value === previous.value ? previous : { value, count: previous.count + (value ? 1 : 0) };
  if (current !== previous) setPrevious(current);
  return () => current.count;
}

/**
 * 要素に渡す属性の値を、状態から計算する。属性をオブジェクトにまとめて返す hooks で使う。
 * JSX に直接書く属性では使わない（変換が computed で包む）
 */
export const useAttribute = <T>(compute: () => T): MaybeSignal<T> => compute();
