// Dialog と Popover を閉じたあとに、フォーカスを戻す要素。React にも Hono にも依存しない
import { lastPressed } from "../lib/last-press";

const POPUPS = ':is([role="menu"], [role="listbox"], [data-scope="popover"][data-part="content"])';

// 開くボタン（aria-controls）のない Popover を、何から開いたか
const openers = new WeakMap<Element, HTMLElement>();

// 外された Dialog と Popover の、これからフォーカスを戻す要素
const returning = new Set<HTMLElement>();

/** 開くボタンのない Popover を開いたときに、戻り先を覚える */
export const rememberOpener = (popup: Element, opener: HTMLElement) =>
  void openers.set(popup, opener);

/**
 * 閉じた一覧や Popover の中の要素なら、それを開いたボタンを返す。Menu の項目などから Dialog を開くと、
 * Dialog を閉じるときには一覧が隠れていて、項目には戻れないため。入れ子なら、外側までさかのぼる
 */
export function findVisible(element: HTMLElement | null) {
  let target = element;
  while (target && !target.checkVisibility()) {
    const popup: Element | null = target.closest(POPUPS);
    if (!popup) return null;
    const opener =
      document.querySelector<HTMLElement>(`[aria-controls="${popup.id}"]`) ?? openers.get(popup);
    target = opener && !popup.contains(opener) ? opener : null;
  }
  return target;
}

/**
 * 開くボタンを使わずに開くときの戻り先を返す。開く直前に呼ぶ。
 * 押したボタンがあれば、フォーカスも置く。置いておけば、閉じたときにブラウザが戻す
 */
export function takeOpener() {
  const pressed = findVisible(lastPressed());
  pressed?.focus({ preventScroll: true });
  if (pressed) return pressed;
  const focused = document.activeElement;
  if (focused instanceof HTMLElement && focused !== document.body) return focused;
  // Dialog を外すのと同時に次の Dialog を開くと、フォーカスはまだ戻っていない
  for (const element of returning) {
    const target = findVisible(element);
    if (target) return target;
  }
  return null;
}

/**
 * 要素が外されるときに使う。close で閉じ、フォーカスを戻す restore は、画面の更新が終わってから呼ぶ。
 * React は、画面を更新している間に移ったフォーカスを onFocus に渡さない。その間に戻すと、
 * Select と Combobox がフォーカスに気づかず、キーを押しても開かない。target は戻り先
 */
export function closeRemoved(
  element: HTMLElement,
  target: HTMLElement | null,
  close: () => void,
  restore: () => void,
) {
  const focused = document.activeElement;
  const isOutside = focused && focused !== document.body && !element.contains(focused);
  close();
  // close でブラウザが戻した分を外す。残すと、あとで戻しても何も起きない
  if (!isOutside && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  if (target) returning.add(target);
  queueMicrotask(() => {
    if (target) returning.delete(target);
    // React の StrictMode では、外した直後に、同じ要素をまた開く
    if (!element.contains(document.activeElement)) restore();
  });
}
