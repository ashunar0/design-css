// AppShell の左の欄を、狭い画面で Drawer として開閉する動き。React にも Hono にも依存しない

// app-shell.css の @media と同じ幅
const WIDE = "(width >= 48rem)";

/**
 * 開いている間だけ呼ぶ。画面が広くなったら閉じる。広い画面では、閉じていても左の欄が表示される。
 * 中で Dialog を開いている間は待つ。一緒に閉じると、スマートフォンの向きを変えただけで入力した内容が失われる
 */
export function closeWhenWide(element: HTMLElement, close: () => void) {
  const wide = window.matchMedia(WIDE);
  const check = () => {
    if (wide.matches && !element.querySelector("dialog[open]")) close();
  };
  check();
  wide.addEventListener("change", check);
  // close は親の要素に伝わらないので、キャプチャで受ける
  element.addEventListener("close", check, true);
  return () => {
    wide.removeEventListener("change", check);
    element.removeEventListener("close", check, true);
  };
}

/**
 * 押すと、このタブでほかのページに移るリンクか。ルーターの Link は preventDefault してから自分で移動するので、
 * defaultPrevented は見ない
 */
export function isPageLink(event: MouseEvent) {
  if (!(event.target instanceof Element)) return false;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return false;
  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  return link !== null && !link.hasAttribute("download") && ["", "_self"].includes(link.target);
}
