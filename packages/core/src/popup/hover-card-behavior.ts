// HoverCard の動き。React には依存しない。表示するまでの動きは Tooltip と同じ hover-behavior.ts で、
// ここには、中にリンクやボタンを置くために必要な動きを書く
import { isComposing } from "../functions/is-composing";
import {
  createHoverBehavior,
  isUsingKeyboard,
  type HoverConfig,
  type HoverGroup,
} from "./hover-behavior";
import { anchorOf } from "./popup-behavior";

const cards: HoverGroup = { closeShown: null };

/** 部品 1 つにつき 1 回だけ呼び、描き直しても同じものを使う */
export function createHoverCardBehavior() {
  let id = "";
  let openDelay = 0;
  // マウスが、基準の要素か content の上にあるか
  let isInside = false;
  // 閉じるときに、基準の要素へフォーカスを戻している間。フォーカスで表示し直さない
  let isRestoring = false;

  const contentOf = () => document.getElementById(id);
  const hasFocus = () => contentOf()?.contains(document.activeElement) ?? false;

  const hover = createHoverBehavior({
    group: cards,
    // 中にフォーカスがあるまま隠すと、キーボードの操作がページの先頭に戻る
    beforeClose() {
      if (!hasFocus()) return;
      isRestoring = true;
      anchorOf(id)?.focus({ preventScroll: true });
      isRestoring = false;
    },
  });

  return {
    update(next: HoverConfig & { id: string }) {
      id = next.id;
      openDelay = next.openDelay;
      hover.update(next);
    },
    dispose: hover.dispose,

    onPointerEnter(event: PointerEvent) {
      isInside = true;
      hover.onPointerEnter(event);
    },
    onPointerLeave(event: PointerEvent) {
      isInside = false;
      // キーボードで中を操作している間は、マウスが動いても閉じない
      if (isUsingKeyboard() && hasFocus()) return;
      if (!event.buttons) return hover.onPointerLeave(event);
      // 中の文字をドラッグで選択している間は、外に出ても閉じない。離した場所が外なら閉じる
      window.addEventListener("pointerup", () => isInside || hover.onPointerLeave(event), {
        once: true,
      });
    },

    // ここから下は、基準の要素から呼ぶ
    onPointerDown: hover.onPointerDown,
    onClick: hover.onClick,
    // リンクの一覧を Tab で移動するたびに表示されないように、マウスと同じ時間だけ待つ
    onFocus(event: FocusEvent) {
      if (!isRestoring) hover.onFocus(event, openDelay);
    },

    /** 基準の要素と content から呼ぶ。その 2 つの間でフォーカスが移ったときは閉じない */
    onBlur(event: FocusEvent) {
      const next = event.relatedTarget;
      if (next instanceof Node && [anchorOf(id), contentOf()].some((e) => e?.contains(next)))
        return;
      // 中の文字を押すと、フォーカスがなくなる。別のウィンドウに切り替えたときも届く
      if (!next && (isInside || !document.hasFocus())) return;
      hover.onBlur();
    },
    /** content から呼ぶ。中を操作しているときの Esc は、外側の Dialog などを閉じない。閉じるのは hover-behavior.ts */
    onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || isComposing(event)) return;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}

export type HoverCardBehavior = ReturnType<typeof createHoverCardBehavior>;
