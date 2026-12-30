// packages/react/src/components/top-layer/use-top-layer.ts から作ったファイル。直接編集しない（pnpm build:hono）
import { ignoreHeldKey } from "@design-css/core/internal";
import { useValue, useWatch } from "../../../lib/state";

/**
 * 開くボタンにあるフォーカスを、開いた一覧に移す。Zag.js は次のフレームで移すので、その前に押したキーが
 * 開くボタンに届く。Menu では Enter が ↓ として扱われ、強調が次の項目（削除など）に移る
 */
function focusContent(positioner: HTMLElement) {
  const content = positioner.firstElementChild as HTMLElement | null;
  const trigger = document.activeElement;
  if (!content || trigger?.getAttribute("aria-controls") !== content.id) return;
  // 中に入力欄などがあれば、最初にフォーカスする要素を Zag.js が選ぶ
  if (content.querySelector(FOCUSABLE)) return;
  // 次の描画で外れるが、付いたままだとフォーカスできない
  content.hidden = false;
  content.focus({ preventScroll: true });
}
const FOCUSABLE =
  ':is(input, select, textarea, button, a[href], [tabindex="0"], [autofocus], [data-autofocus]):not([role^="menuitem"], [role="option"])';

/**
 * 開いている間だけ、要素をブラウザの最前面の層（top layer）に出す。ref と popover を、その要素に渡す。
 * body の直下に移さないので、置いた場所の data-theme とデザインの変数をそのまま引き継ぐ。
 * 親の overflow で切れず、モーダルの Dialog の中では Dialog の上に出る
 *
 * focus を渡すと、開いた直後に中へフォーカスを移す。Menu と Select で使う
 *
 * manual は、Esc や外側のクリックで閉じない popover。閉じる操作は Zag.js が決める
 */
export function useTopLayer(open: () => boolean, { focus = false } = {}) {
  const [element, setElement] = useValue<HTMLElement | null>(null);
  // Zag.js は次のフレームで位置を計算するので、その前に出しておく
  useWatch(
    () => (open() ? element() : null),
    (element) => {
      if (!element) return;
      element.showPopover();
      ignoreHeldKey();
      if (focus) focusContent(element);
      return () => {
        element.hidePopover();
        // Zag.js は、閉じたあとも位置を残す。残すと、次に開いた瞬間に前の位置に出て、マウスの下の項目が反応する。
        // 開くときに消すと、計算が先に終わっていた場合に、計算した位置まで消える
        element.style.removeProperty("--x");
        element.style.removeProperty("--y");
        ignoreHeldKey();
      };
    },
  );
  return { element, ref: setElement, popover: "manual" } as const;
}
