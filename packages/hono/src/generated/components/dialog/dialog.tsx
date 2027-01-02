/** @jsxImportSource hono/jsx */
// packages/react/src/components/dialog/dialog.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { createContext, useContext } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import {
  DialogCloseIconButton,
  DialogCloseTrigger,
  DialogContent,
  DialogTrigger,
  useDialogState,
  type DialogCloseButtonProps,
  type DialogContextProps,
  type DialogRootProps,
  type DialogState,
  type DialogTriggerProps,
} from "../dialog-base";

// 画面の中央に表示する <dialog>。状態と HTML の土台は Drawer と共通の dialog-base.tsx、見た目は dialog.css
const DialogContext = createContext<DialogState | null>(null);

function useDialog() {
  const context = useContext(DialogContext);
  if (!context) throw new Error("Dialog の部品は Dialog.Root の中に置く");
  return context;
}

type RootProps = DialogRootProps & { role?: "dialog" | "alertdialog" };

function Root(props: RootProps) {
  return (
    <DialogContext.Provider value={useDialogState(props)}>{props.children}</DialogContext.Provider>
  );
}

function Trigger(props: DialogTriggerProps) {
  const dialog = useDialog();
  return <DialogTrigger data-scope="dialog" data-part="trigger" {...props} dialog={dialog} />;
}

function CloseTrigger(props: DialogTriggerProps) {
  const dialog = useDialog();
  return (
    <DialogCloseTrigger data-scope="dialog" data-part="close-trigger" {...props} dialog={dialog} />
  );
}

/**
 * 右上の ×。Content の直下の先頭に置く。先頭に置くと、開いたときのフォーカスがここに移り、
 * 長い Content でも先頭が表示される。入力欄に移す場合は、Root の initialFocusTo を指定する
 */
function CloseButton(props: DialogCloseButtonProps) {
  return (
    <div data-scope="dialog" data-part="close-button">
      <CloseTrigger asChild>
        <DialogCloseIconButton {...props} />
      </CloseTrigger>
    </div>
  );
}

function Content(props: ComponentProps<"dialog">) {
  const dialog = useDialog();
  return (
    <DialogContent
      {...props}
      dialog={dialog}
      layer={<div data-scope="dialog" data-part="layer" />}
      data-scope="dialog"
      data-part="content"
    />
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
function Context({ children }: DialogContextProps) {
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
