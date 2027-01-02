/** @jsxImportSource hono/jsx */
// packages/react/src/components/dialog-base/dialog-base.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { Fragment, useId, useLayoutEffect, useRef, useState } from "hono/jsx";
import type { ComponentProps, MouseEvent, ReactNode, RefObject, SyntheticEvent } from "../../../jsx";
import { Slot } from "../../lib/slot";
import {
  useComputed,
  useControllable,
  useRiseCount,
  useValue,
  useWatchAll,
  type MaybeSignal,
} from "../../../lib/state";
import { Icon } from "../icon";
import { IconButton, type IconButtonProps } from "../icon-button";
import {
  afterExit,
  createDialogBehavior,
  type ClosedBy,
  type DialogBehavior,
  type DialogConfig,
} from "@design-css/core/internal";

// Dialog と Drawer に共通の、素の <dialog> の土台。見た目は dialog-base.css、開閉やフォーカスの動きは dialog-behavior.ts。
// ここは、open の値を持つことと、HTML を出すことだけをする。data-scope と data-part は、それぞれの部品が渡す

export type DialogRootProps = {
  /** Content の id。Trigger の commandfor などもこれに合わせる。省略すると自動で付ける */
  id?: string;
  open?: MaybeSignal<boolean | undefined>;
  defaultOpen?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  /** false にすると、背景を操作できるまま開く */
  modal?: boolean;
  /**
   * 閉じる操作。any は Esc と外側のクリック、closerequest は Esc だけ、none はどちらでも閉じない。
   * 中で候補の一覧などを開いているときの背面のクリックは、一覧だけを閉じる。
   * 既定は any。非モーダルと alertdialog は closerequest
   */
  closedby?: ClosedBy;
  /**
   * 閉じたときに、開いたボタンがなくなっているか無効になっている場合に、フォーカスを移す要素。
   * ボタンに戻したあとで、一覧の更新などでボタンがなくなった場合も移す。
   * 一覧の行から開き、保存や削除でその行が消える画面で指定する
   */
  returnFocusTo?: RefObject<HTMLElement | null>;
  /**
   * 開いたときに、最初にフォーカスを移す要素。省略すると、最初の操作できる要素に移る。
   * × を置き、開いてすぐに入力する Dialog で指定する
   */
  initialFocusTo?: RefObject<HTMLElement | null>;
  /**
   * 閉じている間は、Content の中身を描かない。開くたびに、入力欄が最初の値に戻る。
   * 閉じるときは、アニメーションが終わってから消す
   */
  unmountOnExit?: boolean;
  children?: ReactNode;
};

export type DialogState = DialogConfig & {
  titleId: string;
  descriptionId: string;
  /** 開いているかを読む */
  open: () => boolean;
  behavior: DialogBehavior;
  /** setOpen を呼ぶたびに変わる。利用側が開閉を断ったときも、<dialog> を open の値に戻すために見る */
  request: () => object;
  returnFocusTo?: RefObject<HTMLElement | null>;
  initialFocusTo?: RefObject<HTMLElement | null>;
  unmountOnExit: boolean;
};

/** Root の状態。返した値を、それぞれの部品の context に入れる */
export function useDialogState({
  id,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal = true,
  role,
  closedby = modal && role !== "alertdialog" ? "any" : "closerequest",
  returnFocusTo,
  initialFocusTo,
  unmountOnExit = false,
}: DialogRootProps & Pick<DialogConfig, "role">): DialogState {
  const generatedId = useId();
  const contentId = id ?? generatedId;
  const [behavior] = useState(createDialogBehavior);
  const [request, setRequest] = useValue<object>({});
  const [open, setOpen] = useControllable(openProp, defaultOpen, (next) => {
    setRequest({});
    onOpenChange?.({ open: next });
  });
  return {
    id: contentId,
    titleId: `${contentId}-title`,
    descriptionId: `${contentId}-description`,
    open,
    setOpen,
    modal,
    role,
    closedby,
    behavior,
    request,
    returnFocusTo,
    initialFocusTo,
    unmountOnExit,
  };
}

/** 土台の部品が受け取る、Root の状態 */
type WithDialog = { dialog: DialogState };

// command / commandfor は、React の型にまだ無い
const invoker = (command: "show-modal" | "close", id: string): object => ({
  command,
  commandfor: id,
});

export type DialogTriggerProps = ComponentProps<"button"> & { asChild?: boolean };

export function DialogTrigger({
  dialog,
  asChild = false,
  onClick,
  ...props
}: DialogTriggerProps & WithDialog) {
  const { id, open, modal, behavior } = dialog;
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      {...(asChild ? {} : { type: "button" })}
      aria-haspopup="dialog"
      aria-expanded={computed(() => open() ? "true" : "false")}
      aria-controls={id}
      // 非モーダルで開く command は無い
      {...(modal ? invoker("show-modal", id) : {})}
      {...props}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        behavior.onTriggerClick(event, (event.currentTarget as HTMLButtonElement), dialog);
      }}
    />
  );
}

export function DialogCloseTrigger({
  dialog,
  asChild = false,
  onClick,
  ...props
}: DialogTriggerProps & WithDialog) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      {...(asChild ? {} : { type: "button" })}
      {...invoker("close", dialog.id)}
      {...props}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        dialog.behavior.onCloseTriggerClick(event, (event.currentTarget as HTMLButtonElement), dialog);
      }}
    />
  );
}

export type DialogCloseButtonProps = Omit<
  IconButtonProps,
  "asChild" | "label" | "size" | "children"
> & {
  /** 読み上げの名前 */
  label?: string;
};

/** × のボタン。CloseTrigger の中に置く */
export function DialogCloseIconButton({ label = "閉じる", ...props }: DialogCloseButtonProps) {
  return (
    <IconButton {...props} label={label} size="sm">
      <Icon>
        {/* Lucide の X と同じ形 */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width={2}
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </Icon>
    </IconButton>
  );
}

type DialogContentProps = ComponentProps<"dialog"> &
  WithDialog & {
    /**
     * 開いている間、Toast を置く入れ物（modal-stack.ts）。data-part="layer" を付ける。
     * 末尾に置くと、className の gap や space-y で余白が増えるので、先頭に置く
     */
    layer: ReactNode;
  };

export function DialogContent({
  dialog,
  layer,
  ref,
  children,
  onCancel,
  onClose,
  onKeyDown,
  ...props
}: DialogContentProps) {
  const { id, role, modal, open, behavior, request } = dialog;
  const { returnFocusTo, initialFocusTo, unmountOnExit } = dialog;
  const contentRef = useRef<HTMLDialogElement>(null);
  // 開いた回数。閉じるアニメーションの途中で開き直したときも、中身を作り直すために key にする
  const count = useRiseCount(open);
  // 何回目に開いた分まで、閉じるアニメーションが終わったか。終わるまでは中身を残す
  const [exited, setExited] = useValue(() => (open() ? -1 : 0));
  const isPresent = useComputed(() => open() || exited() !== count());

  useLayoutEffect(() => {
    if (contentRef.current) return behavior.attach(contentRef.current);
  }, [behavior]);
  useLayoutEffect(() => behavior.setReturnFocusTo(returnFocusTo), [behavior, returnFocusTo]);
  useLayoutEffect(() => behavior.setInitialFocusTo(initialFocusTo), [behavior, initialFocusTo]);
  // 描き直すたびに呼ぶと、<form method="dialog"> で閉じてから close イベントが届くまでの間に、また開いてしまう
  useWatchAll(
    () => [open(), request(), id, role, modal, unmountOnExit],
    () => {
      behavior.sync(open(), { id, role, modal });
      if (unmountOnExit && !open() && contentRef.current)
        return afterExit(contentRef.current, () => setExited(count()));
    },
  );

  // React は command イベントを扱わないので、直接受ける。Hono の useEffect は次のフレームまで動かず、
  // その間に押すと、ブラウザが直接開閉して open の値とずれるので、useLayoutEffect で登録する
  useLayoutEffect(() => {
    const element = contentRef.current;
    const onCommand = (event: Event) => behavior.onCommand(event, dialog);
    element?.addEventListener("command", onCommand);
    return () => element?.removeEventListener("command", onCommand);
  });

  return (
    <dialog
      id={id}
      role={role}
      aria-labelledby={props["aria-label"] ? undefined : dialog.titleId}
      aria-describedby={dialog.descriptionId}
      closedby={dialog.closedby}
      {...props}
      ref={(node: HTMLDialogElement | null) => {
        contentRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      onCancel={(event: SyntheticEvent<HTMLDialogElement>) => {
        onCancel?.(event);
        behavior.onCancel(event, dialog);
      }}
      onClose={(event: SyntheticEvent<HTMLDialogElement>) => {
        onClose?.(event);
        behavior.onClose(event, dialog);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        behavior.onKeyDown(event, dialog);
      }}
    >
      {layer}
      <Dynamic>{() => unmountOnExit ? isPresent() && <Fragment key={`${count()}`}>{children}</Fragment> : children}</Dynamic>
    </dialog>
  );
}

/** 開閉の状態を読む部品（Context）の props */
export type DialogContextProps = {
  children: (context: { open: boolean; setOpen: (open: boolean) => void }) => ReactNode;
};
