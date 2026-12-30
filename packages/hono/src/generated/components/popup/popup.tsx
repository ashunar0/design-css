/** @jsxImportSource hono/jsx */
// packages/react/src/components/popup/popup.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { useId, useLayoutEffect, useState } from "hono/jsx";
import type { ReactNode, RefObject } from "../../../jsx";
import { read, useControllable, useValue, useWatchAll, type MaybeSignal } from "../../../lib/state";
import {
  createPopupBehavior,
  type PopupBehavior,
  type PopupConfig,
} from "@design-css/core/internal";

// 基準の要素の近くに表示する部品（Popover と Tooltip）の、React 側の状態。
// 位置と文字の指定は popup.css、開閉の動きは popup-behavior.ts、マウスを乗せて表示する動きは hover-behavior.ts

type Side = "top" | "bottom" | "left" | "right";
export type Placement = Side | `${Side}-start` | `${Side}-end`;

export type PopupRootProps = {
  /** Content の id。省略すると自動で付ける */
  id?: string;
  open?: MaybeSignal<boolean | undefined>;
  defaultOpen?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  /** 表示する位置。余白がなければ、反対側など収まる場所に表示する */
  positioning?: { placement?: Placement };
  children?: ReactNode;
};

/** 要素か、要素を入れる ref */
export type AnchorTarget = HTMLElement | RefObject<HTMLElement | null>;

export type Popup = PopupConfig & {
  /** 開いているかを読む */
  open: () => boolean;
  placement?: Placement;
  /** Root の外にある位置の基準 */
  anchor?: MaybeSignal<AnchorTarget | null | undefined>;
  behavior: PopupBehavior;
  /** setOpen を呼ぶたびに変わる。利用側が開閉を断ったときも、要素を open の値に戻すために見る */
  request: () => object;
};

export function usePopup({
  id,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  positioning,
  anchor,
}: PopupRootProps & Pick<Popup, "anchor">): Popup {
  const generatedId = useId();
  const [behavior] = useState(createPopupBehavior);
  const [request, setRequest] = useValue<object>({});
  const [open, setOpen] = useControllable(openProp, defaultOpen, (next) => {
    setRequest({});
    onOpenChange?.({ open: next });
  });
  return {
    id: id ?? generatedId,
    open,
    setOpen,
    placement: positioning?.placement,
    anchor,
    behavior,
    request,
  };
}

/** open の値に合わせて content の要素を開閉する */
export function usePopupContent(
  { id, open, anchor, request, behavior }: Popup,
  contentRef: RefObject<HTMLElement | null>,
) {
  useLayoutEffect(() => {
    if (contentRef.current) return behavior.attach(contentRef.current, id);
  }, [behavior, contentRef, id]);
  // anchor も見るのは、別の行のボタンを押したときのため。外側のクリックで閉じた直後に、開いたまま基準だけが変わる。
  // 描き直すたびに呼ぶと、ブラウザが閉じてから toggle イベントが届くまでの間に、また開いてしまう
  useWatchAll(
    () => [open(), request(), read(anchor), id],
    () => {
      behavior.setAnchor(read(anchor));
      behavior.sync(open(), id);
    },
  );
}
