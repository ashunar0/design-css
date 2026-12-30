// packages/react/src/lib/use-form-reset.ts の Hono 用。React 版は react-dom を使うので、手で書いている
import { useLayoutEffect, useRef } from "hono/jsx";

/**
 * 中の入力欄が入っているフォームがリセットされたあとに、onReset を呼ぶ。
 * ブラウザが入力欄を戻し、使う側の onReset が終わったあとに呼ぶので、ここで値を変更できる。
 * リセットが取り消された場合は呼ばない。
 *
 * React 版の formAction は受け取るだけ。Hono は、<form action> の送信が終わってもリセットしない
 */
export function useFormReset(
  /** フォームの部品（input か select）か、その親を返す */
  getElement: () => HTMLElement | null,
  onReset: () => void,
  _options?: { formAction?: boolean },
) {
  const latest = useRef({ getElement, onReset });
  useLayoutEffect(() => {
    latest.current = { getElement, onReset };
  });
  // フォームではなく document で受け取る。Hono は、要素をフォームに入れる前に useLayoutEffect を呼ぶことがあり、
  // その時点ではフォームがわからない
  useLayoutEffect(() => {
    const handleReset = (event: Event) => {
      const element = latest.current!.getElement();
      const control = element?.matches("input, select")
        ? element
        : element?.querySelector("input, select");
      const { form } = (control ?? {}) as Partial<HTMLInputElement>;
      if (!form || form !== event.target) return;
      setTimeout(() => {
        if (!event.defaultPrevented) latest.current!.onReset();
      });
    };
    document.addEventListener("reset", handleReset, { capture: true });
    return () => document.removeEventListener("reset", handleReset, { capture: true });
  }, []);
}
