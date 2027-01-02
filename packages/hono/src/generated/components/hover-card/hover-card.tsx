/** @jsxImportSource hono/jsx */
// packages/react/src/components/hover-card/hover-card.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { createContext, useContext, useLayoutEffect, useRef, useState } from "hono/jsx";
import type { ComponentProps, FocusEvent, MouseEvent, PointerEvent } from "../../../jsx";
import { Slot } from "../../lib/slot";
import { read, useWatchAll, type MaybeSignal } from "../../../lib/state";
import { usePopup, usePopupContent, type Popup, type PopupRootProps } from "../popup";
import { createHoverCardBehavior, type HoverCardBehavior } from "@design-css/core/internal";
import { passivePopover } from "../top-layer";

// 素の <div popover="manual"> で作る。書いた場所に描くが、最前面に表示するので切り取られない。
// Trigger のすぐ後ろに置くと、Tab で中に移れる
type HoverCardContextValue = Popup & { hover: HoverCardBehavior };

const HoverCardContext = createContext<HoverCardContextValue | null>(null);

function useHoverCard() {
  const context = useContext(HoverCardContext);
  if (!context) throw new Error("HoverCard の部品は HoverCard.Root の中に置く");
  return context;
}

type RootProps = PopupRootProps & {
  /** マウスを乗せるか、フォーカスしてから表示するまでの時間（ミリ秒） */
  openDelay?: number;
  /** 離れてから閉じるまでの時間（ミリ秒） */
  closeDelay?: number;
  /** true にすると表示しない */
  disabled?: MaybeSignal<boolean | undefined>;
};

/**
 * リンクなどにマウスを乗せるか、キーボードでフォーカスすると、詳しい情報を表示する。
 * タッチでは表示しないので、ほかの画面でも確認できる情報だけを置く
 */
function Root({ openDelay = 600, closeDelay = 300, disabled, children, ...props }: RootProps) {
  const popup = usePopup(props);
  const { id, open, setOpen } = popup;
  const [hover] = useState(createHoverCardBehavior);
  // setOpen は描き直すたびに変わるので、React では描き直すたびに呼ぶことになる
  useWatchAll(
    () => [open(), read(disabled), setOpen, openDelay, closeDelay, id],
    () =>
      hover.update({
        id,
        open: open(),
        setOpen,
        openDelay,
        closeDelay,
        disabled: read(disabled) ?? false,
      }),
  );
  useLayoutEffect(() => hover.dispose, [hover]);
  return (
    <HoverCardContext.Provider value={{ ...popup, hover }}>{children}</HoverCardContext.Provider>
  );
}

type TriggerProps = ComponentProps<"a"> & { asChild?: boolean };

// onFocus と onBlur は、Hono 版では名前が変わる。props に残すと、使う側が渡した関数が 2 回呼ばれる
function Trigger({ asChild = false, onFocus, onBlur, ...props }: TriggerProps) {
  const { id, hover } = useHoverCard();
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-scope="hover-card"
      data-part="trigger"
      {...props}
      onPointerEnter={(event: PointerEvent<HTMLAnchorElement>) => {
        props.onPointerEnter?.(event);
        hover.onPointerEnter(event);
      }}
      onPointerLeave={(event: PointerEvent<HTMLAnchorElement>) => {
        props.onPointerLeave?.(event);
        hover.onPointerLeave(event);
      }}
      onPointerDown={(event: PointerEvent<HTMLAnchorElement>) => {
        props.onPointerDown?.(event);
        hover.onPointerDown();
      }}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        props.onClick?.(event);
        hover.onClick();
      }}
      onFocusIn={(event: FocusEvent<HTMLAnchorElement>) => {
        onFocus?.(event);
        hover.onFocus(event);
      }}
      onFocusOut={(event: FocusEvent<HTMLAnchorElement>) => {
        onBlur?.(event);
        hover.onBlur(event);
      }}
      data-popup-anchor={id}
    />
  );
}

/** 中にリンクやボタンを置ける。Trigger のすぐ後ろに置く。`<p>` の中には置けない */
function Content({
  ref,
  onPointerEnter,
  onPointerLeave,
  onKeyDown,
  ...props
}: Omit<ComponentProps<"div">, "id" | "popover">) {
  const card = useHoverCard();
  const contentRef = useRef<HTMLDivElement>(null);
  usePopupContent(card, contentRef);
  const { hover } = card;
  // フォーカスが外れたときの名前が React と Hono で違うので、直接受ける
  useLayoutEffect(() => {
    const element = contentRef.current;
    element?.addEventListener("focusout", hover.onBlur);
    return () => element?.removeEventListener("focusout", hover.onBlur);
  }, [hover]);
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 中の操作とマウスの位置を見るだけで、押す要素ではない
    <div
      role="group"
      data-placement={card.placement}
      {...props}
      id={card.id}
      popover="manual"
      {...passivePopover}
      ref={(node: HTMLElementTagNameMap["div"] | null) => {
        contentRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        hover.onPointerEnter(event);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        hover.onPointerLeave(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        hover.onKeyDown(event);
      }}
      data-scope="hover-card"
      data-part="content"
    />
  );
}

export const HoverCard = { Root, Trigger, Content };
