// キーを押し続けたときの扱い。React には依存しない。
// Enter を押し続けると、ブラウザは click を繰り返す。その間にフォーカスが移ると、移った先のボタンまで実行される

type KeyEvent = Pick<KeyboardEvent, "key" | "repeat" | "preventDefault">;

/** ボタンの onKeyDown を包む。Enter を押し続けても、1 回だけ実行する */
export const pressOnce =
  <E extends KeyEvent>(onKeyDown?: (event: E) => void) =>
  (event: E) => {
    // 先に止める。Zag.js が渡す onKeyDown は、止めた keydown では動かない
    if (event.key === "Enter" && event.repeat) event.preventDefault();
    onKeyDown?.(event);
  };

let waiting = false;

/**
 * 押したままの Enter と Space を、離すまで無視する。Dialog や一覧を開閉した直後に呼ぶ。
 * 入力欄にフォーカスが移ったときの、フォームの送信も防ぐ
 */
export function ignoreHeldKey() {
  if (waiting) return;
  waiting = true;
  const stop = () => {
    waiting = false;
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("keyup", stop, true);
    window.removeEventListener("blur", stop);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // 押し直した
    if (!event.repeat) return stop();
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    // Zag.js の一覧は、止めた keydown でも項目を選択する
    event.stopPropagation();
  };
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", stop, true);
  window.addEventListener("blur", stop);
}
