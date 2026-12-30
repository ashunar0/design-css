import { useState } from "react";
import {
  AppShell,
  Badge,
  Button,
  Icon,
  IconButton,
  Input,
  Sidebar,
  VisuallyHidden,
} from "@design-css/react";
import { check, search } from "../icons";

const channels = [
  { name: "全体連絡", unread: true, mentions: 3 },
  { name: "請求", unread: true, mentions: 0 },
  { name: "2026 年度の取引先との契約の更新に関する相談", unread: false, mentions: 0 },
];

/** 画面全体に使う部品なので、確認画面では高さと最小の幅を決めて表示する */
function Sample({ size }: { size?: "sm" }) {
  const [current, setCurrent] = useState("ホーム");
  const [panel, setPanel] = useState(false);
  // ルーターの Link と同じように、aria-current は子の要素が付ける
  const link = (name: string) => ({
    href: "#app-shell",
    "aria-current": current === name ? ("page" as const) : undefined,
    onClick: (event: React.MouseEvent) => {
      event.preventDefault();
      setCurrent(name);
    },
  });
  return (
    <AppShell.Root
      style={{ height: "24rem", minWidth: "44rem", border: "1px solid var(--ui-color-border)" }}
    >
      <AppShell.Sidebar>
        <AppShell.Header>
          <strong>サンプル商事</strong>
        </AppShell.Header>
        <AppShell.Body>
          <Sidebar.Content size={size} aria-label={`メニュー（${size ?? "md"}）`}>
            <Sidebar.Group>
              {["ホーム", "検索"].map((name) => (
                <Sidebar.MenuItem key={name}>
                  <Sidebar.MenuButton asChild>
                    <a {...link(name)}>
                      <Icon>{name === "検索" ? search : check}</Icon>
                      <Sidebar.MenuLabel>{name}</Sidebar.MenuLabel>
                    </a>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Group>
            <Sidebar.Group label="チャンネル">
              {channels.map(({ name, unread, mentions }) => (
                <Sidebar.MenuItem key={name}>
                  <Sidebar.MenuButton asChild unread={unread}>
                    <a {...link(name)}>
                      <Icon>{check}</Icon>
                      <Sidebar.MenuLabel>{name}</Sidebar.MenuLabel>
                      {mentions > 0 && (
                        <Badge tone="danger" size="sm">
                          <VisuallyHidden>メンション</VisuallyHidden>
                          {mentions}
                        </Badge>
                      )}
                    </a>
                  </Sidebar.MenuButton>
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Group>
          </Sidebar.Content>
        </AppShell.Body>
      </AppShell.Sidebar>
      <AppShell.Main>
        <AppShell.Header>
          <strong style={{ flex: 1 }}>{current}</strong>
          <Button
            size="sm"
            emphasis="outline"
            aria-expanded={panel}
            onClick={() => setPanel(!panel)}
          >
            スレッド
          </Button>
        </AppShell.Header>
        <AppShell.Body role="log" aria-label={`メッセージ（${size ?? "md"}）`} tabIndex={0}>
          {Array.from({ length: 20 }, (_, index) => (
            <p key={index} style={{ margin: 0, padding: "0.5rem 1rem" }}>
              <VisuallyHidden>送信者: 佐藤</VisuallyHidden>
              {index + 1} 件目のメッセージ
            </p>
          ))}
        </AppShell.Body>
        <div data-testid="composer" style={{ padding: "0.75rem 1rem" }}>
          <Input aria-label="メッセージを入力" />
        </div>
      </AppShell.Main>
      {panel && (
        <AppShell.Panel aria-label="スレッド">
          <AppShell.Header>
            <strong style={{ flex: 1 }}>スレッド</strong>
            <IconButton label="スレッドを閉じる" onClick={() => setPanel(false)}>
              <Icon>{check}</Icon>
            </IconButton>
          </AppShell.Header>
          <AppShell.Body>
            <p style={{ margin: 0, padding: "0.5rem 1rem" }}>返信はありません。</p>
          </AppShell.Body>
        </AppShell.Panel>
      )}
    </AppShell.Root>
  );
}

export function AppShellSection() {
  return (
    <section id="app-shell">
      <h2>AppShell・Sidebar</h2>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1.5rem" }}>
        <div style={{ overflowX: "auto" }}>
          <Sample />
        </div>
        <div style={{ overflowX: "auto" }}>
          <Sample size="sm" />
        </div>
      </div>
    </section>
  );
}
