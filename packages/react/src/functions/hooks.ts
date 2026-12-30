"use client";

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import {
  type CopyState,
  createCopy,
  trackHeading,
  onHotkey,
  warnBeforeLeave,
  createSubmitGuard,
  watchVisible,
} from "@design-css/core/functions";

/** 最後に描画したときの値を持つ。useEffectEvent は React 19.2 からなので使わない */
function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** コピーのボタン。state は "idle"・"copied"・"failed" */
export function useCopy(timeout?: number) {
  const [state, setState] = useState<CopyState>("idle");
  const [behavior] = useState(() => createCopy(setState, timeout));
  useEffect(() => behavior.dispose, [behavior]);
  return { state, copy: behavior.copy };
}

/** 二重送信の防止。run に渡した処理が終わるまで、次の run を無視する */
export function useSubmitGuard() {
  const [isPending, setIsPending] = useState(false);
  const [run] = useState(() => createSubmitGuard(setIsPending));
  return { isPending, run };
}

/**
 * isDirty が true の間、ページを離れる前にブラウザの確認を表示する。
 * 返り値は、すぐに解除する関数。保存した直後に location で移動する場合は、移動の前に呼ぶ。
 * state の変更は、移動が始まるまでに画面に反映されないことがあるため
 */
export function useLeaveWarning(isDirty: boolean) {
  const stop = useRef<() => void>(undefined);
  const allowLeave = useCallback(() => stop.current?.(), []);
  useEffect(() => {
    if (!isDirty) return;
    stop.current = warnBeforeLeave();
    return allowLeave;
  }, [isDirty, allowLeave]);
  return allowLeave;
}

/** キーを押したら run を実行する。keys の書き方は onHotkey と同じ */
export function useHotkey(keys: string, run: (event: KeyboardEvent) => void) {
  const latest = useLatest(run);
  useEffect(() => onHotkey(keys, (event) => latest.current(event)), [keys, latest]);
}

/**
 * ref の要素が画面に近づいたら onVisible を呼ぶ
 * @param isWatching 読み込み中と、読み込みに失敗したあとは false にする
 */
export function useVisible(
  ref: RefObject<HTMLElement | null>,
  isWatching: boolean,
  onVisible: () => void,
  { root, margin }: { root?: RefObject<HTMLElement | null>; margin?: number } = {},
) {
  const latest = useLatest(onVisible);
  useEffect(() => {
    if (!isWatching || !ref.current) return;
    return watchVisible(ref.current, () => latest.current(), { root: root?.current, margin });
  }, [ref, isWatching, root, margin, latest]);
}

/**
 * いま読んでいる見出しの要素を返す
 * @param find 見出しを、ページに出てくる順に返す関数
 * @param options.key ページの内容が変わったら、違う値を渡す。見出しを探し直す
 */
export function useCurrentHeading(
  find: () => Iterable<HTMLElement>,
  { root, line, key }: { root?: RefObject<HTMLElement | null>; line?: number; key?: unknown } = {},
) {
  const [current, setCurrent] = useState<HTMLElement>();
  const latest = useLatest(find);
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- 見出しを探し直すまで、前のページの見出しを返さない
    setCurrent(undefined);
    return trackHeading([...latest.current()], setCurrent, { root: root?.current, line });
  }, [root, line, key, latest]);
  return current;
}
