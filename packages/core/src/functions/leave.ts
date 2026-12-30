/**
 * ページを閉じるときや、別のページに移動するときに、ブラウザの確認を表示する。返り値の関数で解除する。
 * アプリの中の画面の移動では表示しない。必要な場合は、ルーターの機能を使う
 */
export function warnBeforeLeave() {
  const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
  addEventListener("beforeunload", onBeforeUnload);
  return () => removeEventListener("beforeunload", onBeforeUnload);
}
