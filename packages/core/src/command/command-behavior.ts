// Command の動き。React には依存しない。候補の一覧は、使う側が自由に描くので、画面の要素から調べる。
// 「操作の対象になっている項目」の値は持たず、setHighlighted で頼む
import { isComposing } from "../functions/is-composing";

/** 描き直しで変わるので、値が変わるたびに update で渡す */
export type CommandConfig = {
  /** 操作の対象になっている項目の id。なければ空文字 */
  highlighted: string;
  setHighlighted: (id: string) => void;
  setEmpty: (isEmpty: boolean) => void;
};

// asChild の子に Link などを渡すと、data-scope は子のものになる
const ITEM = '[role="option"]';

/** 部品 1 つにつき 1 回だけ呼び、描き直しても同じものを使う */
export function createCommandBehavior() {
  let config: CommandConfig | null = null;
  let list: HTMLElement | null = null;
  // マウスが最後に動いた位置。キーで一覧がスクロールすると、動かしていないマウスの下に別の項目が来る
  let pointerAt = "";

  const items = () => [...(list?.querySelectorAll<HTMLElement>(ITEM) ?? [])];
  const enabled = () => items().filter((item) => item.getAttribute("aria-disabled") !== "true");

  const highlight = (item: HTMLElement | undefined, scrolls = true) => {
    config?.setHighlighted(item?.id ?? "");
    if (!item || !list || !scrolls) return;
    // 先頭の項目では、グループの見出しも表示する
    if (item === enabled()[0]) list.scrollTop = 0;
    else item.scrollIntoView({ block: "nearest" });
  };
  const refresh = () => {
    config?.setEmpty(items().length === 0);
    const all = enabled();
    if (!all.some((item) => item.id === config?.highlighted)) highlight(all[0]);
  };

  return {
    update(next: CommandConfig) {
      config = next;
    },
    /** 一覧の要素を受け取る。返す関数は、外されるときに呼ぶ */
    attach(element: HTMLElement) {
      list = element;
      refresh();
      // サーバーの検索結果が届いたときなど、いつ変わっても、対象の項目がある状態にする
      const observer = new MutationObserver(refresh);
      observer.observe(element, {
        childList: true,
        subtree: true,
        attributeFilter: ["aria-disabled"],
      });
      return () => {
        observer.disconnect();
        list = null;
      };
    },
    /** 最初と、入力した文字が変わり、一覧を描き直したあとに呼ぶ。いちばん上の項目を対象にする */
    restart() {
      refresh();
      highlight(enabled()[0]);
    },

    /** 入力欄から呼ぶ。利用側の onKeyDown を先に呼び、preventDefault していたら何もしない */
    onKeyDown(event: KeyboardEvent) {
      // 変換を確定する Enter と、変換の候補を選ぶ矢印キー
      if (event.defaultPrevented || isComposing(event)) return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const all = enabled();
      const index = all.findIndex((item) => item.id === config?.highlighted);
      if (event.key === "ArrowDown") highlight(all[(index + 1) % all.length]);
      else if (event.key === "ArrowUp") highlight(all.at(index <= 0 ? -1 : index - 1));
      else if (event.key === "Home") highlight(all[0]);
      else if (event.key === "End") highlight(all.at(-1));
      // 押し続けても 1 回だけ。リンクの項目は、クリックするとそのまま移動する
      else if (event.key === "Enter") {
        if (!event.repeat) all[index]?.click();
      } else return;
      event.preventDefault();
    },
    /** 項目から呼ぶ */
    onPointerMove(event: PointerEvent, item: HTMLElement) {
      const at = `${event.screenX},${event.screenY}`;
      if (event.pointerType === "touch" || at === pointerAt) return;
      pointerAt = at;
      if (item.id !== config?.highlighted && item.getAttribute("aria-disabled") !== "true")
        highlight(item, false);
    },
  };
}

export type CommandBehavior = ReturnType<typeof createCommandBehavior>;
