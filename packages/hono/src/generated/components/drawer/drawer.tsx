/** @jsxImportSource hono/jsx */
// packages/react/src/components/drawer/drawer.tsx から作ったファイル。直接編集しない（pnpm build:hono）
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

// 画面の端から開く <dialog>。状態と HTML の土台は Dialog と共通の dialog-base.tsx、見た目は drawer.css
type Placement = "right" | "left" | "bottom";

const DrawerContext = createContext<(DialogState & { placement: Placement }) | null>(null);

function useDrawer() {
  const context = useContext(DrawerContext);
  if (!context) throw new Error("Drawer の部品は Drawer.Root の中に置く");
  return context;
}

type RootProps = DialogRootProps & {
  /** 開く位置。right と left は画面の高さいっぱい、bottom は中身の高さに合わせて表示する */
  placement?: Placement;
};

function Root({ placement = "right", ...props }: RootProps) {
  const state = useDialogState(props);
  return (
    <DrawerContext.Provider value={{ ...state, placement }}>
      {props.children}
    </DrawerContext.Provider>
  );
}

function Trigger(props: DialogTriggerProps) {
  const drawer = useDrawer();
  return <DialogTrigger data-scope="drawer" data-part="trigger" {...props} dialog={drawer} />;
}

/** 閉じるボタン。asChild で Sidebar.MenuButton を渡すと、目次のリンクを押したときに閉じる */
function CloseTrigger(props: DialogTriggerProps) {
  const drawer = useDrawer();
  return (
    <DialogCloseTrigger data-scope="drawer" data-part="close-trigger" {...props} dialog={drawer} />
  );
}

/** 右上の ×。Content の直下の先頭に置く。Body を使う場合は、スクロールしても残る */
function CloseButton(props: DialogCloseButtonProps) {
  return (
    <div data-scope="drawer" data-part="close-button">
      <CloseTrigger asChild>
        <DialogCloseIconButton {...props} />
      </CloseTrigger>
    </div>
  );
}

function Content(props: ComponentProps<"dialog">) {
  const drawer = useDrawer();
  return (
    <DialogContent
      data-placement={drawer.placement}
      {...props}
      dialog={drawer}
      layer={<div data-scope="drawer" data-part="layer" />}
      data-scope="drawer"
      data-part="content"
    />
  );
}

function Title(props: ComponentProps<"h2">) {
  // oxlint-disable-next-line jsx-a11y/heading-has-content -- 中身は props で渡す
  return <h2 id={useDrawer().titleId} {...props} data-scope="drawer" data-part="title" />;
}

function Description(props: ComponentProps<"div">) {
  return (
    <div id={useDrawer().descriptionId} {...props} data-scope="drawer" data-part="description" />
  );
}

/**
 * 本文。長い場合は、見出しと Footer を残して、この中だけがスクロールする。
 * Content の直下か、Content の直下のフォームの直下に置く。ほかの場所では、Content 全体がスクロールする
 */
function Body(props: ComponentProps<"div">) {
  return <div {...props} data-scope="drawer" data-part="body" />;
}

/** ボタンを右に寄せて並べる。フォームの中にも置ける */
function Footer(props: ComponentProps<"div">) {
  return <div {...props} data-scope="drawer" data-part="footer" />;
}

/** 開閉の状態を読む */
function Context({ children }: DialogContextProps) {
  const { open, setOpen } = useDrawer();
  return children({ open: open(), setOpen });
}

export const Drawer = {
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
