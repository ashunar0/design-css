// 基準の要素の近くに表示する部品（Popover と Tooltip）の動き。React には依存しない。
// 位置は popup.css の anchor positioning で決まり、popover="auto" の Esc と外側のクリックはブラウザが処理する。
// 「開いているか」の値は持たない。開閉の操作が来たら setOpen で頼み、値が決まったら sync で要素に反映する
import { ignoreHeldKey } from "../lib/held-key";
import { createEscapeWatch } from "../top-layer/escape-watch";
import { closeInnerDialogs } from "../top-layer/inner-dialogs";
import { closeRemoved, findVisible, rememberOpener, takeOpener } from "../top-layer/opener";

/** 描き直しで変わるので、呼ぶたびに最新のものを渡す */
export type PopupConfig = {
  /** content の id */
  id: string;
  setOpen: (open: boolean) => void;
};

const find = (selector: string) => document.querySelector<HTMLElement>(selector);

/** 開閉するボタン。Tooltip では null */
const triggerOf = (id: string) => find(`[popovertarget="${id}"]:not([popovertargetaction="hide"])`);

/** 位置の基準。data-popup-anchor がなければ、開閉するボタン */
export const anchorOf = (id: string) => find(`[data-popup-anchor="${id}"]`) ?? triggerOf(id);

type AnchorTarget = HTMLElement | { readonly current: HTMLElement | null };

const isShown = (element: HTMLElement) => element.matches(":popover-open");

// ブラウザが popovertarget を実行するボタンか。フォームの送信ボタン、button 以外の要素、
// commandfor もあるボタン（Dialog.Trigger と重ねたとき）では実行しない
const runsPopoverTarget = (element: HTMLElement) =>
  element instanceof HTMLButtonElement &&
  element.popoverTargetElement !== null &&
  !element.hasAttribute("commandfor") &&
  !(element.type === "submit" && element.form);

/** 部品 1 つにつき 1 回だけ呼び、描き直しても同じものを使う */
export function createPopupBehavior() {
  let content: HTMLElement | null = null;
  // 開いてから、閉じたあとの後片付けが済むまで true
  let active = false;
  // Tab などで外へ移ったので、閉じたあとにフォーカスを戻さない
  let left = false;
  // 使う側が渡した位置の基準。閉じたあとに DOM の順で後片付けをするときも読めるよう、ここで持つ
  let anchor: AnchorTarget | null | undefined;
  // 開くボタンも anchor もない Popover（Popover.Anchor と open だけ）で、閉じたときにフォーカスを戻す要素
  let opener: HTMLElement | null = null;
  const escapeWatch = createEscapeWatch();
  const givenAnchor = () => (anchor instanceof HTMLElement ? anchor : (anchor?.current ?? null));

  const show = (element: HTMLElement, id: string) => {
    left = false;
    active = true;
    ignoreHeldKey();
    escapeWatch.start();
    // Safari はクリックしたボタンにフォーカスを置かない。置いておけば、閉じたときにブラウザが戻す。
    // Tooltip（dialog ではない）は、マウスを乗せただけで開くので、フォーカスを動かさない
    if (element instanceof HTMLDialogElement && !triggerOf(id)) {
      givenAnchor()?.focus({ preventScroll: true });
      opener = givenAnchor() ?? takeOpener();
      if (opener) rememberOpener(element, opener);
    }
    // source を渡すと、CSS の位置の基準と、Tab で移る順番（基準の次）が決まる
    element.showPopover({
      source: givenAnchor() ?? anchorOf(id) ?? undefined,
    });
  };

  // フォーカスのほかの後片付け。フォーカスを戻す要素を返す
  const cleanUp = (id: string) => {
    active = false;
    ignoreHeldKey();
    escapeWatch.stop();
    const target = triggerOf(id) ?? givenAnchor() ?? opener;
    opener = null;
    return target;
  };

  const restoreFocus = (element: HTMLElement, target: HTMLElement | null) => {
    // 外側のクリックで閉じたときと、DOM から外れて閉じたときは、ブラウザがフォーカスを戻さない。
    // 補わないと、キーボードの操作がページの先頭に戻る
    const focused = document.activeElement;
    if (!focused || focused === document.body || element.contains(focused))
      findVisible(target)?.focus({ preventScroll: true });
  };

  const afterClose = (element: HTMLElement, id: string) => {
    if (!active) return;
    const target = cleanUp(id);
    if (!left) restoreFocus(element, target);
  };

  return {
    /** content を受け取る。返す関数は、外されるときに呼ぶ。DOM から消える前でも後でもよい */
    attach(element: HTMLElement, id: string) {
      content = element;
      return () => {
        // 先に空にして、ここで閉じた分を利用側に知らせない
        content = null;
        const hide = () => {
          closeInnerDialogs(element);
          if (isShown(element)) element.hidePopover();
        };
        if (!active) return hide();
        const target = cleanUp(id);
        // ほかの要素に移ったあとと、フォーカスを受け取らない Tooltip では、何も戻さない
        if (left || !(element instanceof HTMLDialogElement)) return hide();
        closeRemoved(element, target, hide, () => restoreFocus(element, target));
      };
    },
    /** Root の外にある位置の基準を渡す。sync より先に呼ぶ */
    setAnchor(target: AnchorTarget | null | undefined) {
      if (target === anchor) return;
      anchor = target;
      // 開いたまま基準が変わったら、いったん閉じる。続けて呼ばれる sync が、新しい基準の近くに開く
      if (content && isShown(content)) content.hidePopover();
    },
    /** 開閉の値を要素に反映する。値が変わったときと、setOpen を呼んだあとだけ呼ぶ */
    sync(open: boolean, id: string) {
      if (!content || open === isShown(content)) return;
      if (open) {
        show(content, id);
      } else {
        closeInnerDialogs(content);
        content.hidePopover();
        afterClose(content, id);
      }
    },

    // 利用側の onClick などを先に呼び、そのあとに呼ぶ。利用側が preventDefault していたら何もしない
    onTriggerClick(
      event: MouseEvent,
      button: HTMLElement,
      open: boolean,
      { setOpen }: PopupConfig,
    ) {
      if (event.defaultPrevented) return;
      // ブラウザに直接開閉させると、制御している側が止められず、Anchor も使われない
      event.preventDefault();
      // Safari はクリックしたボタンにフォーカスを置かない。置いておけば、閉じたときにブラウザが戻す
      button.focus();
      setOpen(!open);
    },
    onCloseTriggerClick(event: MouseEvent, button: HTMLElement, { setOpen }: PopupConfig) {
      // ブラウザが閉じるときは、onToggle に届く
      if (!event.defaultPrevented && !runsPopoverTarget(button)) setOpen(false);
    },
    // Esc や外側のクリックで、ブラウザが直接閉じたとき
    onToggle(event: Event, { id, setOpen }: PopupConfig) {
      if (!content || event.target !== content) return;
      const open = isShown(content);
      if (!open) afterClose(content, id);
      setOpen(open);
    },
    // content と、開閉するボタンから呼ぶ。Tab などでフォーカスが外へ移ったら閉じる。
    // 開いたままだと、移った先を隠すことがある
    onFocusOut(event: FocusEvent, { id, setOpen }: PopupConfig) {
      const next = event.relatedTarget;
      if (!content || !active || !(next instanceof Node)) return;
      if ([content, triggerOf(id), anchorOf(id), givenAnchor()].some((e) => e?.contains(next)))
        return;
      left = true;
      if (isShown(content)) {
        setOpen(false);
        return;
      }
      // ブラウザが閉じている途中。ここで断られて開き直すと例外になるので、閉じ終わるのを待つ。
      // ふつうは onToggle に届くが、Safari は、モーダルの Dialog を開いて閉じたときに toggle を出さない
      setTimeout(() => {
        if (!content || !active || isShown(content)) return;
        afterClose(content, id);
        setOpen(false);
      });
    },
    onKeyDown(event: KeyboardEvent, { setOpen }: PopupConfig) {
      // 中の Popover の Esc も届くので、自分のものだけ見る
      if (
        escapeWatch.swallowed(event) &&
        event.target instanceof Element &&
        event.target.closest("[popover]") === content
      )
        setOpen(false);
    },
  };
}

export type PopupBehavior = ReturnType<typeof createPopupBehavior>;
