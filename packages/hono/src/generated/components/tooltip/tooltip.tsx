/** @jsxImportSource hono/jsx */
// packages/react/src/components/tooltip/tooltip.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { createContext, useContext, useLayoutEffect, useRef, useState } from "hono/jsx";
import type { ComponentProps, FocusEvent, PointerEvent, MouseEvent } from "../../../jsx";
import { Slot } from "../../lib/slot";
import { read, useValue, useWatchAll, type MaybeSignal } from "../../../lib/state";
import { usePopup, usePopupContent, type Popup, type PopupRootProps } from "../popup";
import { createHoverBehavior, type HoverBehavior, anchorOf } from "@design-css/core/internal";
import { passivePopover } from "../top-layer";

// 素の <span popover="manual"> で作る。文の中（<p> の中）の文字にも付けられるように、div ではなく span にする。
// 書いた場所に描くが、最前面に表示するので切り取られない
type TooltipContextValue = Popup & {
  hover: HoverBehavior;
  /** 説明として渡すかを読む */
  describes: () => boolean;
};

const TooltipContext = createContext<TooltipContextValue | null>(null);

function useTooltip() {
  const context = useContext(TooltipContext);
  if (!context) throw new Error("Tooltip の部品は Tooltip.Root の中に置く");
  return context;
}

type RootProps = PopupRootProps & {
  /** マウスを乗せてから表示するまでの時間（ミリ秒） */
  openDelay?: number;
  /** 離れてから閉じるまでの時間（ミリ秒） */
  closeDelay?: number;
  /** true にすると表示しない */
  disabled?: MaybeSignal<boolean | undefined>;
};

/**
 * マウスを乗せるか、キーボードでフォーカスすると表示する。タッチでは表示しないので、
 * 操作に必要な説明は入れない。アイコンだけのボタンには、別に aria-label を付ける
 */
function Root({ openDelay = 400, closeDelay = 150, disabled, children, ...props }: RootProps) {
  const popup = usePopup(props);
  const { id, open, setOpen } = popup;
  const [hover] = useState(createHoverBehavior);
  // aria-label と同じ文なら、説明としては渡さない。同じ文が 2 回読み上げられるため
  const [describes, setDescribes] = useValue(false);
  useWatchAll(
    () => [open(), id],
    () =>
      setDescribes(
        open() &&
          anchorOf(id)?.getAttribute("aria-label")?.trim() !==
            document.getElementById(id)?.textContent?.trim(),
      ),
  );
  // setOpen は描き直すたびに変わるので、React では描き直すたびに呼ぶことになる
  useWatchAll(
    () => [open(), read(disabled), setOpen, openDelay, closeDelay],
    () =>
      hover.update({
        open: open(),
        setOpen,
        openDelay,
        closeDelay,
        disabled: read(disabled) ?? false,
      }),
  );
  useLayoutEffect(() => hover.dispose, [hover]);
  return (
    <TooltipContext.Provider value={{ ...popup, hover, describes }}>
      {children}
    </TooltipContext.Provider>
  );
}

type TriggerProps = ComponentProps<"button"> & { asChild?: boolean };

// onFocus と onBlur は、Hono 版では名前が変わる。props に残すと、使う側が渡した関数が 2 回呼ばれる
function Trigger({ asChild = false, onFocus, onBlur, ...props }: TriggerProps) {
  const { id, describes, hover } = useTooltip();
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      {...(asChild ? {} : { type: "button" })}
      data-scope="tooltip"
      data-part="trigger"
      {...props}
      onPointerEnter={(event: PointerEvent<HTMLButtonElement>) => {
        props.onPointerEnter?.(event);
        hover.onPointerEnter(event);
      }}
      onPointerLeave={(event: PointerEvent<HTMLButtonElement>) => {
        props.onPointerLeave?.(event);
        hover.onPointerLeave(event);
      }}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        props.onPointerDown?.(event);
        hover.onPointerDown();
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        props.onClick?.(event);
        hover.onClick();
      }}
      onFocusIn={(event: FocusEvent<HTMLButtonElement>) => {
        onFocus?.(event);
        hover.onFocus(event);
      }}
      onFocusOut={(event: FocusEvent<HTMLButtonElement>) => {
        onBlur?.(event);
        hover.onBlur();
      }}
      aria-describedby={
        computed(() => [props["aria-describedby"], describes() && id].filter(Boolean).join(" ") || undefined)
      }
      data-popup-anchor={id}
    />
  );
}

function Content({
  ref,
  onPointerEnter,
  onPointerLeave,
  ...props
}: Omit<ComponentProps<"span">, "id" | "popover">) {
  const tooltip = useTooltip();
  const contentRef = useRef<HTMLSpanElement>(null);
  usePopupContent(tooltip, contentRef);
  return (
    <span
      role="tooltip"
      data-placement={tooltip.placement}
      {...props}
      id={tooltip.id}
      popover="manual"
      {...passivePopover}
      ref={(node: HTMLElementTagNameMap["span"] | null) => {
        contentRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        tooltip.hover.onPointerEnter(event);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        tooltip.hover.onPointerLeave(event);
      }}
      data-scope="tooltip"
      data-part="content"
    />
  );
}

export const Tooltip = { Root, Trigger, Content };
