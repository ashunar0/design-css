/**
 * ブラウザの検証のエラーを、入力のたびにいったん外し、画面に反映されたあとで付け直す。
 * Firefox は、エラーの吹き出しを、input イベントが入力欄に届いた時点の検証の結果で閉じる。
 * 描画のあとで外すと間に合わず、正しい値を送信したあとも吹き出しが残り、下にあるボタンを押せなくなる
 * @param getMessage いまのエラー文。なければ空文字
 * @returns 登録を外す関数
 */
export function watchCustomValidity(input: HTMLInputElement, getMessage: () => string) {
  const restore = () => input.setCustomValidity(getMessage());
  const controller = new AbortController();
  const { signal } = controller;
  const handleInput = () => {
    if (!getMessage()) return;
    input.setCustomValidity("");
    window.addEventListener("input", restore, { once: true, signal });
    // 使う側がイベントを途中で止めると、window まで届かない
    setTimeout(restore);
  };
  input.addEventListener("input", handleInput, { signal });
  return () => controller.abort();
}
