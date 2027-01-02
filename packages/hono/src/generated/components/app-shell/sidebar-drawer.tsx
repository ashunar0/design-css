/** @jsxImportSource hono/jsx */
// packages/react/src/components/app-shell/sidebar-drawer.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { createContext, useContext, useRef } from "hono/jsx";
import type { ComponentProps, MouseEvent, ReactNode } from "../../../jsx";
import { closeWhenWide, isPageLink } from "@design-css/core/internal";
import { useWatch, type MaybeSignal } from "../../../lib/state";
import {
  DialogCloseTrigger,
  DialogContent,
  DialogTrigger,
  useDialogState,
  type DialogState,
  type DialogTriggerProps,
} from "../dialog-base/dialog-base";

// AppShell の左の欄を、狭い画面で Drawer として開く。app-shell.tsx はサーバーコンポーネントでも使えるので、
// 状態を持つものをこのファイルに分ける。
// 中身は、広い画面でも狭い画面でも同じ <dialog> に置く。広い画面では、閉じた <dialog> を CSS で普通の欄として
// 表示する。画面の幅で要素を入れ替えないので、中の状態が残り、サーバーの HTML のままで正しく表示される
const SidebarDrawerContext = createContext<DialogState | null>(null);

function useSidebarDrawer() {
  const context = useContext(SidebarDrawerContext);
  if (!context)
    throw new Error(
      "AppShell.SidebarTrigger と SidebarCloseTrigger は、sidebarDrawer を指定した AppShell.Root の中に置く",
    );
  return context;
}

type ProviderProps = {
  open?: MaybeSignal<boolean | undefined>;
  onOpenChange?: (details: { open: boolean }) => void;
  children?: ReactNode;
};

export function SidebarDrawerProvider({ children, ...props }: ProviderProps) {
  return (
    <SidebarDrawerContext.Provider value={useDialogState(props)}>
      {children}
    </SidebarDrawerContext.Provider>
  );
}

/** 左の欄。省略できる */
export function Sidebar({ children, ...props }: ComponentProps<"aside">) {
  const drawer = useContext(SidebarDrawerContext);
  return (
    <aside {...props} data-scope="app-shell" data-part="sidebar">
      {drawer ? (
        <SidebarContent drawer={drawer} label={props["aria-label"]}>
          {children}
        </SidebarContent>
      ) : (
        children
      )}
    </aside>
  );
}

type SidebarContentProps = { drawer: DialogState; label?: string; children?: ReactNode };

function SidebarContent({ drawer, label = "メニュー", children }: SidebarContentProps) {
  const { open, setOpen } = drawer;
  const contentRef = useRef<HTMLDialogElement>(null);
  useWatch(open, (isOpen) => {
    if (isOpen && contentRef.current)
      return closeWhenWide(contentRef.current, () => setOpen(false));
  });
  return (
    <DialogContent
      ref={contentRef}
      // 広い画面では普通の欄なので、Dialog として読み上げない
      role={computed(() => open() ? undefined : "none")}
      aria-label={computed(() => open() ? label : undefined)}
      aria-labelledby={undefined}
      aria-describedby={undefined}
      dialog={drawer}
      layer={<div data-scope="app-shell" data-part="layer" />}
      onClick={(event: MouseEvent<HTMLDialogElement>) => {
        if (open() && isPageLink(event)) setOpen(false);
      }}
      data-scope="app-shell"
      data-part="sidebar-content"
    >
      {children}
    </DialogContent>
  );
}

/** 左の欄を開くボタン。広い画面では表示しない。asChild で IconButton などを渡す */
export function SidebarTrigger(props: DialogTriggerProps) {
  const drawer = useSidebarDrawer();
  return (
    <DialogTrigger
      data-scope="app-shell"
      data-part="sidebar-trigger"
      {...props}
      data-narrow-only=""
      dialog={drawer}
    />
  );
}

/** 左の欄を閉じるボタン。Sidebar の中に置く。広い画面では表示しない */
export function SidebarCloseTrigger(props: DialogTriggerProps) {
  const drawer = useSidebarDrawer();
  return (
    <DialogCloseTrigger
      data-scope="app-shell"
      data-part="sidebar-close-trigger"
      {...props}
      data-narrow-only=""
      dialog={drawer}
    />
  );
}
