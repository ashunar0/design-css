// Toast を表示する場所と、サーバーでの動き。React には依存しない
import { ref } from "@zag-js/store";
import type { Options } from "@zag-js/toast";
import { modalStack } from "../top-layer/modal-stack";

/**
 * 題名などに渡された要素を、Zag.js の変化の追跡から外す。Hono では、Zag.js が通知を中のオブジェクトまで
 * Proxy に包み直すので、そのままだと、要素の中の部品が状態を持てない。React の要素は、もとから対象外
 */
export function keepElements<T extends Options>(toast: T): T {
  for (const content of [toast.title, toast.description, toast.action?.label])
    if (typeof content === "object" && content) ref(content);
  return toast;
}

/**
 * toaster を作る。サーバーでは誰も表示しないので、1 つの store を使い続けると、呼んだ分だけメモリに残る。
 * 呼ぶたびに新しい store を使って捨てる。返り値と、promise() に渡した処理はブラウザと同じ
 */
export function createForRuntime<T extends object>(create: () => T): T {
  const toaster = create();
  if (typeof document !== "undefined") return toaster;
  const entries = Object.entries(toaster).map(([name, value]) => [
    name,
    typeof value === "function"
      ? (...args: unknown[]) =>
          (create()[name as keyof T] as (...args: unknown[]) => unknown)(...args)
      : value,
  ]);
  return Object.fromEntries(entries) as T;
}

// モーダルの <dialog> を開くと、外にあるものは後ろに隠れ、操作も読み上げもできなくなる。
// そこで Toast を 1 つの入れ物に描き、入れ物ごと一番手前の Dialog へ移し、閉じたら body に戻す。
// 中身は作り直さないので、表示中の Toast も aria-live の要素もそのまま残る
export function createToastHost() {
  if (typeof document === "undefined") return null;
  const host = document.createElement("div");
  host.style.display = "contents";
  return host;
}

// 出したばかりで、まだ読み上げられていない Toast（Zag.js は表示したあとに data-mounted を付ける）
const FRESH_TOAST = '[data-scope="toast"][data-part="root"]:not([data-mounted])';

/** 入れ物を一番手前の Dialog に置き続ける。返す関数でやめて、入れ物を外す */
export function placeToastHost(host: HTMLElement) {
  const place = () => {
    const parent = modalStack.top() ?? document.body;
    if (host.parentElement === parent) return;
    // 中にフォーカスがあるまま移すと blur が届かず、Zag.js が「操作中」とみなし続け、いつまでも消えない。
    // 先に外しておけば、Dialog が、開いたボタンにフォーカスを戻す
    if (host.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    parent.append(host);
    const group = host.querySelector<HTMLElement>("[popover]");
    // 移すと popover が閉じるので、もう一度最前面に出す。jsdom には showPopover がない
    group?.showPopover?.();

    // Safari は、マウスを乗せたまま移した要素から離れても mouseout を出さない。
    // 補わないと、Zag.js が「乗っている」とみなし続け、いつまでも消えない。
    // React は mouseout から onMouseLeave を呼び、Hono は mouseleave をそのまま受け取る
    document.addEventListener(
      "pointermove",
      ({ target }) => {
        if (!(target instanceof Node) || host.contains(target)) return;
        for (const type of ["mouseout", "mouseleave"])
          group?.dispatchEvent(
            new MouseEvent(type, {
              bubbles: type === "mouseout",
              relatedTarget: target,
            }),
          );
      },
      { capture: true, once: true },
    );

    // aria-live の要素は、中身が入ったまま移すと読み上げられないおそれがある。
    // Dialog の開閉と同時に出した Toast は、移し終わってから見せて、あとから入った中身として扱わせる
    // Hono は、Dialog を開いたあとに Toast を描くので、移した直後に入ってきたものも同じにする
    const fresh = new Set<HTMLElement>();
    const hideFresh = () => {
      for (const toast of host.querySelectorAll<HTMLElement>(FRESH_TOAST)) {
        toast.style.visibility = "hidden";
        fresh.add(toast);
      }
    };
    hideFresh();
    const observer = new MutationObserver(hideFresh);
    observer.observe(host, { childList: true, subtree: true });
    window.setTimeout(() => {
      observer.disconnect();
      for (const toast of fresh) toast.style.visibility = "";
    }, 100);
  };
  place();
  const unsubscribe = modalStack.subscribe(place);
  return () => {
    unsubscribe();
    host.remove();
  };
}
