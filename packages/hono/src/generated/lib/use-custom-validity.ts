// packages/react/src/lib/use-custom-validity.ts から作ったファイル。直接編集しない（pnpm build:hono）
import { useLayoutEffect, useRef } from "hono/jsx";
import { watchCustomValidity } from "@design-css/core/internal";
import { useWatch } from "../../lib/state";

/** ブラウザの検証に、独自のエラーを加える。エラー文が空なら外す */
export function useCustomValidity(
  getInput: () => HTMLInputElement | null,
  /** エラー文。状態から計算する */
  message: () => string,
) {
  const latest = useRef("");
  useWatch(message, (text) => {
    latest.current = text;
    getInput()?.setCustomValidity(text);
  });
  useLayoutEffect(
    () => watchCustomValidity(getInput()!, () => latest.current),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 入力欄は、表示している間は変わらない
    [],
  );
}
