// マウスを乗せるか、キーボードでフォーカスすると表示する動き（Tooltip と HoverCard）。React には依存しない。
// HoverCard だけの動きは hover-card-behavior.ts にある。
// 「開いているか」の値は持たず、setOpen で頼む。要素の開閉は popup-behavior.ts が行う
import { isComposing } from "../functions/is-composing";
import type { PopupConfig } from "./popup-behavior";

export type HoverConfig = Pick<PopupConfig, "setOpen"> & {
  open: boolean;
  /** 表示するまでの時間（ミリ秒） */
  openDelay: number;
  /** 離れてから閉じるまでの時間（ミリ秒） */
  closeDelay: number;
  disabled: boolean;
};

/** 一度に 1 つだけ表示する範囲。Tooltip と HoverCard は別にする。HoverCard の中のボタンで Tooltip を表示しても、閉じないように */
export type HoverGroup = {
  /** いま表示しているものを閉じる関数。ほかのものを表示するときに呼ぶ */
  closeShown: (() => void) | null;
};
const tooltips: HoverGroup = { closeShown: null };

// 最後の操作がキーボードか。:focus-visible は使わない。Safari では、Popover などを押して閉じて
// ボタンにフォーカスが戻ったときも真になり、表示されてしまう
let usingKeyboard: boolean | null = null;
// マウスが最後に動いた位置。まだ動いていなければ null
let pointerAt: { x: number; y: number } | null = null;
function watchInput() {
  if (usingKeyboard !== null) return;
  usingKeyboard = false;
  window.addEventListener("pointerdown", () => (usingKeyboard = false), true);
  window.addEventListener(
    "pointermove",
    ({ screenX, screenY }) => (pointerAt = { x: screenX, y: screenY }),
    true,
  );
  window.addEventListener(
    "keydown",
    (event) => {
      // 別のウィンドウに切り替えるキーは、操作に数えない
      if (!event.metaKey && !event.ctrlKey && event.key !== "Alt") usingKeyboard = true;
    },
    true,
  );
}

/** 最後の操作がキーボードか */
export const isUsingKeyboard = () => usingKeyboard === true;

/** enter が、マウスを動かして届いたものか。move は enter のあとに届くので、ここではまだ前の位置が残っている */
const isMoved = ({ screenX, screenY }: PointerEvent) =>
  pointerAt !== null && (pointerAt.x !== screenX || pointerAt.y !== screenY);

/** 部品 1 つにつき 1 回だけ呼び、描き直しても同じものを使う */
export function createHoverBehavior({
  group = tooltips,
  beforeClose,
}: {
  group?: HoverGroup;
  /** 閉じる直前に呼ぶ */
  beforeClose?: () => void;
} = {}) {
  // 待っている間に描き直されるので、引数で受け取らず、update で最新のものに替える
  let config: HoverConfig | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** マウスが動くのを待つのをやめる */
  let stopWaiting: (() => void) | undefined;

  // 待っている開閉は取り消す。同じ値を頼むと、取り消すだけになる
  const request = (open: boolean, delay = 0) => {
    clearTimeout(timer);
    if (!config || config.open === open) return;
    const apply = () => {
      if (!open) beforeClose?.();
      config?.setOpen(open);
    };
    // 開くときは、0 でもイベントの外で開く。Popover が閉じる途中でボタンにフォーカスが戻り、
    // そこで showPopover() を呼ぶと例外になる
    if (open || delay > 0) timer = setTimeout(apply, delay);
    else apply();
  };
  const close = () => request(false);

  // ほかの Tooltip を表示中なら、待たずに切り替える。待っている間にキーボードを使い始めたら、表示しない
  const openByPointer = () => {
    clearTimeout(timer);
    if (!config || config.open) return;
    timer = setTimeout(
      () => {
        if (!usingKeyboard) config?.setOpen(true);
      },
      group === tooltips && group.closeShown ? 0 : config.openDelay,
    );
  };
  // キーボードで移ってページがスクロールすると、動かしていないマウスの下に来た要素にも enter が届く。
  // そこで表示すると、フォーカスしているものの説明が消えるので、マウスが動くまで待つ
  const waitForMove = (enter: PointerEvent) => {
    stopWaiting?.();
    const onMove = (event: PointerEvent) => {
      // 動いていなくても move が届くブラウザがある
      if (event.screenX === enter.screenX && event.screenY === enter.screenY) return;
      stopWaiting?.();
      usingKeyboard = false;
      openByPointer();
    };
    window.addEventListener("pointermove", onMove, true);
    stopWaiting = () => {
      window.removeEventListener("pointermove", onMove, true);
      stopWaiting = undefined;
    };
  };

  // 外側の Dialog や Popover も一緒に閉じる。フォーカスで表示されただけのもののために、Esc を 2 回押させない
  const onEscape = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !isComposing(event)) close();
  };
  const watch = () => {
    if (group.closeShown !== close) group.closeShown?.();
    group.closeShown = close;
    document.addEventListener("keydown", onEscape, true);
  };
  const unwatch = () => {
    document.removeEventListener("keydown", onEscape, true);
    if (group.closeShown === close) group.closeShown = null;
  };

  const ignores = (event: Event) => !config || config.disabled || event.defaultPrevented;

  return {
    /** 値が変わるたびに呼ぶ。React では、描き直すたびに呼ぶ */
    update(next: HoverConfig) {
      watchInput();
      const wasOpen = config?.open ?? false;
      config = next;
      if (next.open && !wasOpen) watch();
      if (!next.open && wasOpen) unwatch();
      if (next.disabled) close();
    },
    /** 外されるときに呼ぶ */
    dispose() {
      clearTimeout(timer);
      stopWaiting?.();
      unwatch();
      config = null;
    },

    // ここから下は、基準の要素から呼ぶ。enter と leave は content からも呼ぶ。
    // 出た内容の上にマウスを移せるようにするため（WCAG 1.4.13）。タッチでは表示しない
    onPointerEnter(event: PointerEvent) {
      if (!config || ignores(event) || event.pointerType === "touch") return;
      if (isMoved(event)) usingKeyboard = false;
      if (usingKeyboard && !config.open) waitForMove(event);
      else openByPointer();
    },
    onPointerLeave(event: PointerEvent) {
      stopWaiting?.();
      if (config && event.pointerType !== "touch") request(false, config.closeDelay);
    },
    // onClick は、キーボードで押したとき
    onPointerDown() {
      stopWaiting?.();
      close();
    },
    onClick: close,
    onFocus(event: FocusEvent, delay = 0) {
      if (!ignores(event) && usingKeyboard) request(true, delay);
    },
    onBlur: close,
  };
}

export type HoverBehavior = ReturnType<typeof createHoverBehavior>;
