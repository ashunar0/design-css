/** @jsxImportSource hono/jsx */
// packages/react/src/components/app-shell/app-shell.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";
import type { MaybeSignal } from "../../../lib/state";
import {
  Sidebar,
  SidebarCloseTrigger,
  SidebarDrawerProvider,
  SidebarTrigger,
} from "./sidebar-drawer";

// 見た目は app-shell.css が data-* 属性に当てる。ここは属性を出すだけ

type RootProps = ComponentProps<"div"> & {
  /**
   * 幅が 48rem 未満の画面では Sidebar を隠し、SidebarTrigger を押したときに左から開く。
   * 省略すると、狭い画面でも Sidebar を横に並べる
   */
  sidebarDrawer?: boolean;
  /** sidebarDrawer を指定したときの、開閉の状態。広い画面では常に閉じる */
  sidebarOpen?: MaybeSignal<boolean | undefined>;
  onSidebarOpenChange?: (details: { open: boolean }) => void;
};

/** 画面全体の枠。Sidebar・Main・Panel を横に並べ、それぞれの Body を中でスクロールさせる */
function Root({
  sidebarDrawer = false,
  sidebarOpen,
  onSidebarOpenChange,
  children,
  ...props
}: RootProps) {
  return (
    <div {...props} data-scope="app-shell" data-part="root">
      {sidebarDrawer ? (
        <SidebarDrawerProvider open={sidebarOpen} onOpenChange={onSidebarOpenChange}>
          {children}
        </SidebarDrawerProvider>
      ) : (
        children
      )}
    </div>
  );
}

function Main(props: ComponentProps<"main">) {
  return <main {...props} data-scope="app-shell" data-part="main" />;
}

/** 右の欄。開いている間だけ置き、aria-label で名前を付ける。狭い画面では Main の代わりに表示する */
function Panel(props: ComponentProps<"aside">) {
  return <aside {...props} data-scope="app-shell" data-part="panel" />;
}

/** 欄の上端の行。スクロールしない */
function Header(props: ComponentProps<"header">) {
  return <header {...props} data-scope="app-shell" data-part="header" />;
}

/** スクロールする範囲。後ろに置いたもの（入力欄など）は、スクロールせずに下端に残る */
function Body(props: ComponentProps<"div">) {
  return <div {...props} data-scope="app-shell" data-part="body" />;
}

export const AppShell = {
  Root,
  Sidebar,
  SidebarTrigger,
  SidebarCloseTrigger,
  Main,
  Panel,
  Header,
  Body,
};
