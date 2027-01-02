// AppShell のサイドバーを開閉する見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { AppShell } from "#ui/app-shell";
import { Collapsible } from "#ui/collapsible";
import { Dialog } from "#ui/dialog";
import { Sidebar } from "#ui/sidebar";

const Shell = ({ onLinkClick, body, sidebar, ...props }) => (
  <AppShell.Root sidebarDrawer {...props}>
    <AppShell.Sidebar {...sidebar}>
      <AppShell.Header>
        <AppShell.SidebarCloseTrigger>閉じる</AppShell.SidebarCloseTrigger>
      </AppShell.Header>
      <AppShell.Body>
        <Sidebar.Content>
          <Sidebar.Group>
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#invoices" onClick={onLinkClick}>
                <Sidebar.MenuLabel>請求書</Sidebar.MenuLabel>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Group>
        </Sidebar.Content>
        <Collapsible.Root>
          <Collapsible.Trigger>詳細</Collapsible.Trigger>
          <Collapsible.Content>詳細の内容</Collapsible.Content>
        </Collapsible.Root>
        <Dialog.Root>
          <Dialog.Trigger>設定</Dialog.Trigger>
          <Dialog.Content aria-label="設定">
            <input aria-label="表示名" />
            <Dialog.CloseTrigger>キャンセル</Dialog.CloseTrigger>
          </Dialog.Content>
        </Dialog.Root>
        <div style={{ height: "2000px" }} />
      </AppShell.Body>
    </AppShell.Sidebar>
    <AppShell.Main>
      <AppShell.Header>
        <AppShell.SidebarTrigger>メニューを開く</AppShell.SidebarTrigger>
      </AppShell.Header>
      <AppShell.Body>{body ?? "本文"}</AppShell.Body>
    </AppShell.Main>
  </AppShell.Root>
);

export const Basic = () => <Shell />;

/** 広い画面だけで隠す。幅と名前を変える */
export const Collapsed = () => (
  <>
    <style>
      {"@media (min-width: 48rem) { .collapsed { display: none } } .wide { width: 300px }"}
    </style>
    <Shell sidebar={{ className: "collapsed wide", "aria-label": "業務メニュー" }} />
  </>
);

/** ルーターの Link と同じように、ブラウザの移動を止めて、自分でページを変える */
export function Router() {
  const [page, setPage] = useState("ホーム");
  return (
    <Shell
      body={<p>{page}</p>}
      onLinkClick={(event) => {
        event.preventDefault();
        setPage("請求書のページ");
      }}
    />
  );
}

/** 開閉の状態を、使う側が持つ */
export function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Shell sidebarOpen={open} onSidebarOpenChange={(details) => setOpen(details.open)} />
      <output>{open ? "open" : "closed"}</output>
      <button onClick={() => setOpen(true)}>外から開く</button>
    </>
  );
}
