// hono/jsx の useEffect と useSyncExternalStore の代わり。変換したコンポーネントが使う（scripts/lib/to-hono.mjs）。
// Hono は useEffect を次のフレームに予約し、その前に画面から消しても取り消さない。ref が null のまま動いて
// エラーになり、後片付けも呼ばれないので、イベントの登録などが残る（hono 5.0.6 で確認）
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useSyncExternalStore as useHonoSyncExternalStore,
} from "hono/jsx";

/** 動く時期は hono/jsx の useEffect と同じ、次のフレーム。その前に消すか deps が変わると、取り消す */
export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]) {
  useLayoutEffect(() => {
    let cleanup: void | (() => void);
    const frame = requestAnimationFrame(() => {
      cleanup = effect();
    });
    return () => {
      cancelAnimationFrame(frame);
      cleanup?.();
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- deps は、呼ぶ側の useEffect に書いたもの
  }, deps);
}

/** hono/jsx のものは、中で useEffect を使う。消したあとは、登録も描き直しもさせない */
export function useSyncExternalStore<T>(
  subscribe: (onChange: () => void) => () => void,
  getSnapshot: () => T,
  getServerSnapshot?: () => T,
): T {
  const removed = useRef(false);
  const latest = useRef<T | undefined>(undefined);
  useLayoutEffect(
    () => () => {
      removed.current = true;
    },
    [],
  );
  const snapshot = useHonoSyncExternalStore(
    useCallback(
      (onChange: () => void) => (removed.current ? () => {} : subscribe(onChange)),
      [subscribe],
    ),
    // 描いたときと同じ値を返すと、描き直さない
    () => (removed.current ? (latest.current as T) : getSnapshot()),
    getServerSnapshot,
  );
  latest.current = snapshot;
  return snapshot;
}
