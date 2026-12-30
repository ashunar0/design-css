/** @jsxImportSource hono/jsx */
// packages/react/src/components/dialog/dialog.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { Fragment, createContext, useContext, useId, useLayoutEffect, useRef, useState } from "hono/jsx";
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

// 素の <dialog> で作る。見た目は dialog.css、開閉やフォーカスの動きは dialog-behavior.ts。
// ここは、open の値を持つことと、HTML を出すことだけをする
type DialogContextValue = DialogConfig & {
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

const DialogContext = createContext<DialogContextValue | null>(null);

function useDialog() {
  const context = useContext(DialogContext);
  if (!context) throw new Error("Dialog の部品は Dialog.Root の中に置く");
  return context;
}

type RootProps = {
  /** Content の id。Trigger の commandfor などもこれに合わせる。省略すると自動で付ける */
  id?: string;
  open?: MaybeSignal<boolean | undefined>;
  defaultOpen?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  /** false にすると、背景を操作できるまま開く */
  modal?: boolean;
  role?: "dialog" | "alertdialog";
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

function Root({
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
  children,
}: RootProps) {
  const generatedId = useId();
  const contentId = id ?? generatedId;
  const [behavior] = useState(createDialogBehavior);
  const [request, setRequest] = useValue<object>({});
  const [open, setOpen] = useControllable(openProp, defaultOpen, (next) => {
    setRequest({});
    onOpenChange?.({ open: next });
  });
  return (
    <DialogContext.Provider
      value={{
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
      }}
    >
      {children}
    </DialogContext.Provider>
  );
}

// command / commandfor は、React の型にまだ無い
const invoker = (command: "show-modal" | "close", id: string): object => ({
  command,
  commandfor: id,
});

type TriggerProps = ComponentProps<"button"> & { asChild?: boolean };

function Trigger({ asChild = false, onClick, ...props }: TriggerProps) {
  const dialog = useDialog();
  const { id, open, modal, behavior } = dialog;
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      {...(asChild ? {} : { type: "button" })}
      aria-haspopup="dialog"
      aria-expanded={computed(() => open() ? "true" : "false")}
      aria-controls={id}
      data-scope="dialog"
      data-part="trigger"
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

function CloseTrigger({ asChild = false, onClick, ...props }: TriggerProps) {
  const dialog = useDialog();
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      {...(asChild ? {} : { type: "button" })}
      data-scope="dialog"
      data-part="close-trigger"
      {...invoker("close", dialog.id)}
      {...props}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        dialog.behavior.onCloseTriggerClick(event, (event.currentTarget as HTMLButtonElement), dialog);
      }}
    />
  );
}

type CloseButtonProps = Omit<IconButtonProps, "asChild" | "label" | "size" | "children"> & {
  /** 読み上げの名前 */
  label?: string;
};

/**
 * 右上の ×。Content の直下の先頭に置く。先頭に置くと、開いたときのフォーカスがここに移り、
 * 長い Content でも先頭が表示される。入力欄に移す場合は、Root の initialFocusTo を指定する
 */
function CloseButton({ label = "閉じる", ...props }: CloseButtonProps) {
  return (
    <div data-scope="dialog" data-part="close-button">
      <CloseTrigger asChild>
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
      </CloseTrigger>
    </div>
  );
}

function Content({
  ref,
  children,
  onCancel,
  onClose,
  onKeyDown,
  ...props
}: ComponentProps<"dialog">) {
  const dialog = useDialog();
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
      data-scope="dialog"
      data-part="content"
    >
      {/* Dialog を開いている間、Toast を置く入れ物（modal-stack.ts）。末尾に置くと、className の gap や
          space-y で余白が増えるので、先頭に置く */}
      <div data-scope="dialog" data-part="layer" />
      <Dynamic>{() => unmountOnExit ? isPresent() && <Fragment key={`${count()}`}>{children}</Fragment> : children}</Dynamic>
    </dialog>
  );
}

function Title(props: ComponentProps<"h2">) {
  // oxlint-disable-next-line jsx-a11y/heading-has-content -- 中身は props で渡す
  return <h2 id={useDialog().titleId} {...props} data-scope="dialog" data-part="title" />;
}

function Description(props: ComponentProps<"div">) {
  return (
    <div id={useDialog().descriptionId} {...props} data-scope="dialog" data-part="description" />
  );
}

/** 本文。Title や Description との間を空ける。フォームの中にも置ける */
function Body(props: ComponentProps<"div">) {
  return <div {...props} data-scope="dialog" data-part="body" />;
}

/** ボタンを右に寄せて並べる。フォームの中にも置ける。長い Content では、一緒にスクロールする */
function Footer(props: ComponentProps<"div">) {
  return <div {...props} data-scope="dialog" data-part="footer" />;
}

/** 開閉の状態を読む */
function Context({
  children,
}: {
  children: (context: { open: boolean; setOpen: (open: boolean) => void }) => ReactNode;
}) {
  const { open, setOpen } = useDialog();
  return children({ open: open(), setOpen });
}

export const Dialog = {
  Root,
  Trigger,
  Content,
  Title,
  Description,
  Body,
  Footer,
  CloseTrigger,
  CloseButton,
  Context,
};
