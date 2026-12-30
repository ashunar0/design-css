/** @jsxImportSource hono/jsx */
// packages/react/src/components/popover/popover.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { createContext, useContext, useRef } from "hono/jsx";
import type { ComponentProps, FocusEvent, MouseEvent, ToggleEvent } from "../../../jsx";
import { Slot } from "../../lib/slot";
import type { MaybeSignal } from "../../../lib/state";
import {
  usePopup,
  usePopupContent,
  type AnchorTarget,
  type Popup,
  type PopupRootProps,
} from "../popup";

// 素の <dialog popover> で作る。dialog にするのは、開いたときに中の最初の操作できる要素へ、
// ブラウザがフォーカスを移すため（div では移さない）。書いた場所に描くが、最前面に表示するので切り取られない
const PopoverContext = createContext<Popup | null>(null);

function usePopover() {
  const context = useContext(PopoverContext);
  if (!context) throw new Error("Popover の部品は Popover.Root の中に置く");
  return context;
}

type RootProps = PopupRootProps & {
  /**
   * 表示する位置の基準にする要素か ref。Trigger を置かずに、押したボタンの近くに 1 つだけ表示する場合に使う。
   * 閉じると、フォーカスをこの要素に移す
   */
  anchor?: MaybeSignal<AnchorTarget | null | undefined>;
};

function Root(props: RootProps) {
  return (
    <PopoverContext.Provider value={usePopup(props)}>{props.children}</PopoverContext.Provider>
  );
}

type TriggerProps = ComponentProps<"button"> & { asChild?: boolean };

/** 見た目は持たない。asChild で Button を渡す */
function Trigger({ asChild = false, onClick, onBlur, ...props }: TriggerProps) {
  const popover = usePopover();
  const { id, open, behavior } = popover;
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      {...(asChild ? {} : { type: "button" })}
      aria-haspopup="dialog"
      aria-expanded={computed(() => open() ? "true" : "false")}
      aria-controls={id}
      data-scope="popover"
      data-part="trigger"
      {...props}
      popovertarget={id}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        behavior.onTriggerClick(event, (event.currentTarget as HTMLButtonElement), open(), popover);
      }}
      onFocusOut={(event: FocusEvent<HTMLButtonElement>) => {
        onBlur?.(event);
        behavior.onFocusOut(event, popover);
      }}
    />
  );
}

/** Trigger とは別の要素の近くに表示するときの、位置の基準 */
function Anchor(props: ComponentProps<"div">) {
  return (
    <div {...props} data-popup-anchor={usePopover().id} data-scope="popover" data-part="anchor" />
  );
}

/** 見た目は持たない。asChild で Button を渡す */
function CloseTrigger({ asChild = false, onClick, ...props }: TriggerProps) {
  const popover = usePopover();
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      {...(asChild ? {} : { type: "button" })}
      data-scope="popover"
      data-part="close-trigger"
      {...props}
      popovertarget={popover.id}
      popovertargetaction="hide"
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        popover.behavior.onCloseTriggerClick(event, (event.currentTarget as HTMLButtonElement), popover);
      }}
    />
  );
}

// onFocusOut は Hono 版の名前。onBlur と 2 つ受けると、片方が呼ばれない
type ContentProps = Omit<ComponentProps<"dialog">, "id" | "popover" | "onBlur" | "onFocusOut"> & {
  /** 中の要素の間でフォーカスが移ったときも呼ばれる */
  onBlur?: (event: FocusEvent<HTMLDialogElement>) => void;
};

/** 書いた場所に置いたまま、開いている間だけ最前面に表示する */
function Content({ ref, onToggle, onBlur, onKeyDown, ...props }: ContentProps) {
  const popover = usePopover();
  const { id, placement, behavior } = popover;
  const contentRef = useRef<HTMLDialogElement>(null);
  usePopupContent(popover, contentRef);
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 開閉と、中から届くイベントを受け取る
    <dialog
      tabindex={-1}
      aria-labelledby={props["aria-label"] ? undefined : `${id}-title`}
      aria-describedby={`${id}-description`}
      data-placement={placement}
      {...props}
      id={id}
      popover="auto"
      ref={(node: HTMLElementTagNameMap["dialog"] | null) => {
        contentRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      onToggle={(event: ToggleEvent<HTMLDialogElement>) => {
        onToggle?.(event);
        behavior.onToggle(event, popover);
      }}
      onFocusOut={(event: FocusEvent<HTMLDialogElement>) => {
        onBlur?.(event);
        behavior.onFocusOut(event, popover);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        behavior.onKeyDown(event, popover);
      }}
      data-scope="popover"
      data-part="content"
    />
  );
}

function Title(props: ComponentProps<"div">) {
  return <div id={`${usePopover().id}-title`} {...props} data-scope="popover" data-part="title" />;
}

function Description(props: ComponentProps<"div">) {
  return (
    <div
      id={`${usePopover().id}-description`}
      {...props}
      data-scope="popover"
      data-part="description"
    />
  );
}

export const Popover = {
  Root,
  Trigger,
  Anchor,
  Content,
  Title,
  Description,
  CloseTrigger,
};
