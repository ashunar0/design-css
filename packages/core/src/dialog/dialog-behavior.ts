// Dialog と Drawer の動き。React にも Hono にも依存しない。
// 「開いているか」の値は持たない。開閉の操作が来たら setOpen で頼み、値が決まったら sync で <dialog> に反映する
import { ignoreHeldKey } from "../lib/held-key";
import { isComposing } from "../functions/is-composing";
import { createEscapeWatch } from "../top-layer/escape-watch";
import { closeInnerDialogs, waitForOuter } from "../top-layer/inner-dialogs";
import { followLayer } from "../top-layer/layer-position";
import { modalStack } from "../top-layer/modal-stack";
import { closeRemoved, findVisible, takeOpener } from "../top-layer/opener";
import { hasDismissiblePopover } from "../top-layer/passive";
import { watchLostButton } from "./focus-fallback";

export type ClosedBy = "any" | "closerequest" | "none";

/** 描き直しで変わるので、呼ぶたびに最新のものを渡す */
export type DialogConfig = {
  id: string;
  modal: boolean;
  role?: "dialog" | "alertdialog";
  closedby: ClosedBy;
  setOpen: (open: boolean) => void;
};

// OS の標準の、ダブルクリックとみなす間隔
const DOUBLE_CLICK_MS = 500;

type FocusTarget = { readonly current: HTMLElement | null };

type ShowConfig = Pick<DialogConfig, "id" | "modal" | "role">;

// ブラウザが command を実行するボタンか。実行しないもの（未対応のブラウザ、フォームの送信ボタン、
// button 以外の要素）は、クリックで同じことをしないと、押しても開閉しない
function runsCommand(element: HTMLElement) {
  return (
    element instanceof HTMLButtonElement &&
    "commandForElement" in element &&
    element.commandForElement !== null &&
    !(element.type === "submit" && element.form)
  );
}

const layerOf = (element: HTMLElement) =>
  element.querySelector<HTMLElement>(':scope > [data-part="layer"]');

// ボタンや指で押している間か。Dialog がある間だけ、いくつあっても 1 回だけ登録する。
// 離したことが届かなくても、次に押したときに正しい値に戻る
let pressing = false;
let dialogs = 0;
const watchPointer = (event: Event) => {
  pressing = event.type === "pointerdown";
};
function countDialogs(change: 1 | -1) {
  dialogs += change;
  if (dialogs !== (change === 1 ? 1 : 0)) return;
  pressing = false;
  for (const type of ["pointerdown", "pointerup", "pointercancel"])
    if (change === 1) window.addEventListener(type, watchPointer, true);
    else window.removeEventListener(type, watchPointer, true);
}

/** Dialog 1 つにつき 1 回だけ呼び、描き直しても同じものを使う */
export function createDialogBehavior() {
  let content: HTMLDialogElement | null = null;
  // 開いている Dialog の、Toast を置く入れ物。閉じたあとの後片付けが済むと null
  let shownLayer: HTMLElement | null = null;
  // 開いたボタン。無ければ、最後に押したボタンか、開く前にフォーカスのあった要素
  let opener: HTMLElement | null = null;
  // 開いたボタンに戻れないときに、フォーカスを移す要素
  let returnFocusTo: FocusTarget | undefined;
  // 開いたときに、最初にフォーカスを移す要素
  let initialFocusTo: FocusTarget | undefined;
  // 閉じたあとに、開いたボタンがなくならないかを見るのをやめる関数
  let stopWatching: (() => void) | null = null;
  const escapeWatch = createEscapeWatch();
  // 外側の Dialog などが閉じている間は開かず、開くのを待つ。待つのをやめる関数
  let stopWaiting: (() => void) | null = null;

  // Dialog の中で候補の一覧などを開いたまま背面を押したら、閉じるのはそれだけにする。Dialog まで閉じると、
  // 入力した内容が失われるため。開いているかは、中に最前面の要素（popover）があるかで見る（passive.ts）。
  // 一覧は押した瞬間に閉じることがあるので、ほかの処理より先に見ておく。
  // Esc で閉じるときも同じ cancel が届くので、その押下が終わったら（click）と、キーを押したら忘れる
  // 開くボタンをダブルクリックすると、2 回目が背面を押したことになる。すぐに閉じないように、これも無視する
  let ignoresPress = false;
  let openedAt = 0;
  let forgetting: ReturnType<typeof setTimeout> | undefined;
  const watchPress = (event: Event) => {
    const { target } = event;
    clearTimeout(forgetting);
    // 指の長押しのように、離しても click が届かないことがある。残すと、そのあとの Android の「戻る」を
    // 無視してしまう。指の場合、cancel は離した少しあとに届くので、時間をおいて忘れる
    if (event.type === "pointerup" || event.type === "pointercancel") {
      forgetting = setTimeout(() => {
        ignoresPress = false;
      }, DOUBLE_CLICK_MS);
      return;
    }
    if (event.type !== "pointerdown" || !content || !(target instanceof Node)) {
      ignoresPress = false;
      return;
    }
    // 開いた直後は、背面を押しても、Chromium では target が html になることがある
    const isOutside = target === content || !content.contains(target);
    ignoresPress =
      (isOutside && event.timeStamp - openedAt < DOUBLE_CLICK_MS) ||
      (target === content && hasDismissiblePopover(content));
  };
  const PRESS_EVENTS = ["pointerdown", "pointerup", "pointercancel", "click", "keydown"];

  // フォーカスのほかの後片付け
  const cleanUp = () => {
    for (const type of PRESS_EVENTS) window.removeEventListener(type, watchPress, true);
    clearTimeout(forgetting);
    ignoresPress = false;
    escapeWatch.stop();
    if (shownLayer) modalStack.remove(shownLayer);
    shownLayer = null;
    ignoreHeldKey();
  };

  const restoreFocus = (element: HTMLDialogElement, opener: HTMLElement | null) => {
    // ブラウザは開く前にフォーカスのあった要素へ戻すが、Safari はクリックしたボタンにフォーカスを置かない。
    // DOM から外れたあとに閉じたときは、どのブラウザも戻さない。補わないと、キーボードの操作がページの先頭に戻る
    const focused = document.activeElement;
    if (!focused || focused === document.body || element.contains(focused)) {
      const target = findVisible(opener);
      // ブラウザが戻すときと同じく、スクロールしない
      target?.focus({ preventScroll: true });
      // 行ごと消えたときのほか、無効になったボタンにもフォーカスは移らない
      if (!target || document.activeElement !== target) returnFocusTo?.current?.focus();
    }
    // Dialog ごと外れたあとにボタンが消えることもあるので、外されてもやめない
    const target = returnFocusTo;
    if (target && opener && document.activeElement === opener)
      stopWatching = watchLostButton(opener, () => target.current);
  };

  const afterClose = (element: HTMLDialogElement) => {
    if (!shownLayer) return;
    cleanUp();
    restoreFocus(element, opener);
    opener = null;
  };

  const show = (element: HTMLDialogElement, config: ShowConfig) => {
    const layer = layerOf(element);
    if (!layer) return;
    // open だけで開いた
    opener ??= takeOpener();
    shownLayer = layer;
    openedAt = performance.now();
    // 描画が遅れると、押してから離すまでの間に開くことがある。離した場所は背面になるが、背面を押したわけでは
    // ないので、閉じない。:active は、押したあとで初めて描いた Dialog のため。指で押している間は :active に
    // ならないことがあるので、指で押したまま初めて描いた Dialog は、離すと閉じることがある
    ignoresPress = pressing || document.documentElement.matches(":active");
    ignoreHeldKey();
    stopWatching?.();
    stopWatching = null;
    escapeWatch.start();
    // closedby が無いブラウザは、背面を押しても閉じない
    if ("closedBy" in HTMLDialogElement.prototype)
      for (const type of PRESS_EVENTS) window.addEventListener(type, watchPress, true);
    if (!config.modal) {
      element.show();
      initialFocusTo?.current?.focus();
      return;
    }
    // 背面のスクロールを止めるとスクロールバーが消える。その幅を CSS に渡さないと、
    // スクロールバーが場所を取る環境（Windows など）で、開くたびにページが横にずれる
    if (!modalStack.top()) {
      const root = document.documentElement;
      root.style.setProperty(
        "--ui-dialog-scrollbar-width",
        `${window.innerWidth - root.clientWidth}px`,
      );
    }
    element.showModal();
    modalStack.add(layer);
    // 確認の Dialog は、閉じるボタンに最初のフォーカスを置く。ブラウザに任せると先頭のボタンに置かれ、
    // それが「削除」だと、Enter を押しただけで実行される
    if (config.role === "alertdialog") {
      element.querySelector<HTMLElement>(`[commandfor="${config.id}"][command="close"]`)?.focus();
    }
    initialFocusTo?.current?.focus();
  };

  const sync = (open: boolean, config: ShowConfig) => {
    stopWaiting?.();
    stopWaiting = null;
    if (!content || open === content.open) return;
    if (open) {
      stopWaiting = waitForOuter(content, () => sync(true, config));
      if (!stopWaiting) show(content, config);
    } else {
      closeInnerDialogs(content);
      content.close();
      afterClose(content);
    }
  };

  return {
    /**
     * <dialog> を受け取る。返す関数は、外されるときに呼ぶ。DOM から消える前でも後でもよい。
     * 開いたまま外されたときも、ここで閉じてフォーカスを戻す
     */
    attach(element: HTMLDialogElement) {
      content = element;
      countDialogs(1);
      const unfollow = followLayer(element);
      return () => {
        countDialogs(-1);
        unfollow();
        stopWaiting?.();
        stopWaiting = null;
        const target = opener;
        opener = null;
        const close = () => {
          // 中の Dialog が開いたままだと、外側を開いたボタンにフォーカスを戻せない
          closeInnerDialogs(element);
          if (element.open) element.close();
        };
        if (shownLayer) {
          cleanUp();
          closeRemoved(element, target, close, () => restoreFocus(element, target));
        } else close();
        if (content === element) content = null;
      };
    },
    /**
     * 開閉の値を <dialog> に反映する。値が変わったときと、setOpen を呼んだあとだけ、要素がページに入り、
     * 中身の更新が終わってから呼ぶ。閉じた Dialog や Popover の中にあるときは、外側が開いたときに開く
     */
    sync,
    /** 開いたボタンに戻れないときに、フォーカスを移す要素を渡す。sync より先に呼ぶ */
    setReturnFocusTo(target: FocusTarget | undefined) {
      returnFocusTo = target;
    },
    /** 開いたときに、最初にフォーカスを移す要素を渡す。sync より先に呼ぶ */
    setInitialFocusTo(target: FocusTarget | undefined) {
      initialFocusTo = target;
    },

    // 利用側の onClick などを先に呼び、そのあとに呼ぶ。利用側が preventDefault していたら何もしない
    onTriggerClick(event: MouseEvent, button: HTMLElement, { setOpen }: DialogConfig) {
      if (event.defaultPrevented) return;
      opener = button;
      // Safari は、クリックしたボタンではなく、外側のフォーカスできる要素にフォーカスを置く。
      // 置いておかないと、閉じたときにブラウザがその要素に戻す
      button.focus();
      if (!runsCommand(button)) setOpen(true);
    },
    onCloseTriggerClick(event: MouseEvent, button: HTMLElement, { setOpen }: DialogConfig) {
      if (event.defaultPrevented || runsCommand(button)) return;
      setOpen(false);
    },
    // ブラウザに直接開閉させると、open の値とずれ、制御している側が閉じるのを止められない
    onCommand(event: Event, { setOpen }: DialogConfig) {
      if (event.target !== content || !("command" in event)) return;
      if (event.command === "show-modal") setOpen(true);
      else if (event.command === "close" || event.command === "request-close") setOpen(false);
      else return;
      event.preventDefault();
    },
    // Esc と外側のクリック。ブラウザに閉じさせず、open の変化として閉じる。
    // 中の input type="file" などの cancel も届くので、自分のものだけ見る
    onCancel(event: Event, { closedby, setOpen }: DialogConfig) {
      if (event.target !== content) return;
      const vetoed = event.defaultPrevented || ignoresPress;
      ignoresPress = false;
      event.preventDefault();
      if (!vetoed && closedby !== "none") setOpen(false);
    },
    // <form method="dialog"> などで、ブラウザが直接閉じたとき。
    // 外されるときに閉じた分の close は、content が null になっているので通らない
    onClose(event: Event, { setOpen }: DialogConfig) {
      if (!content || event.target !== content || content.open) return;
      closeInnerDialogs(content);
      afterClose(content);
      setOpen(false);
    },
    onKeyDown(event: KeyboardEvent, { modal, closedby, setOpen }: DialogConfig) {
      if (event.key !== "Escape" || closedby === "none") return;
      if (isComposing(event) || !(event.target instanceof Element)) return;
      // 中の Dialog の Esc も届くので、自分のものだけ見る
      if (event.target.closest("dialog") !== content) return;
      // Safari 27.2 以前は closedby が無く、非モーダルを Esc で閉じられない
      const unsupported =
        !event.defaultPrevented && !modal && !("closedBy" in HTMLDialogElement.prototype);
      if (escapeWatch.swallowed(event) || unsupported) setOpen(false);
    },
  };
}

/**
 * 閉じるアニメーションが終わったら呼ぶ。sync で閉じたあとに使う。
 * アニメーションがなければ、すぐに呼ぶ。返す関数で取り消す
 */
export function afterExit(element: HTMLElement, done: () => void) {
  // jsdom には getAnimations がない
  const running = element.getAnimations?.() ?? [];
  if (running.length === 0) {
    done();
    return () => {};
  }
  let canceled = false;
  Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
    if (!canceled) done();
  });
  return () => {
    canceled = true;
  };
}

export type DialogBehavior = ReturnType<typeof createDialogBehavior>;
