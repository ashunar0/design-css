// 状態を持たない部品（Actions・Alert・AppShell・Badge・Card・Link・Sidebar・Spinner・VisuallyHidden）の見本
import {
  Actions,
  Alert,
  AppShell,
  Badge,
  Button,
  Card,
  Link,
  Sidebar,
  Spinner,
  VisuallyHidden,
} from "ui";
import { classes, useRef, useState } from "lib";

/** ルーターの Link の代わり。受け取った props を <a> に渡す */
const RouterLink = ({ to, children, ...props }) => (
  <a href={`#${to}`} {...props}>
    {children}
  </a>
);

function Texts() {
  return (
    <div>
      <Badge>標準</Badge>
      <Badge tone="danger" emphasis="outline" size="sm" title="期限切れ" {...classes("own")}>
        期限切れ
      </Badge>
      <Spinner />
      <Spinner size="sm" label="送信中" />
      <Spinner aria-hidden="true" />
      <p>
        <Link href="/guide">ご利用ガイド</Link>
        <Link asChild {...classes("slot")}>
          <RouterLink to="help" {...classes("router-link")}>
            ヘルプ
          </RouterLink>
        </Link>
        <Link asChild>
          <button type="button">再送信</button>
        </Link>
        <VisuallyHidden>読み上げだけの文</VisuallyHidden>
      </p>
      <Actions>
        <Button>保存</Button>
      </Actions>
      <Actions align="between" id="actions">
        <Button>戻る</Button>
        <Button>次へ</Button>
      </Actions>
    </div>
  );
}

function Alerts() {
  return (
    <div>
      <Alert>本文だけ</Alert>
      <Alert tone="info" emphasis="outline" title={<b>要素の見出し</b>} id="info" />
      <Alert.Root tone="danger">
        <Alert.Icon>
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="8" />
          </svg>
        </Alert.Icon>
        <Alert.Title>確認が必要な項目</Alert.Title>
        <Alert.Description>
          次の項目を確認してください。
          <Alert.List>
            <li>金額</li>
            <li>支払期限</li>
          </Alert.List>
          <Alert.List as="ol" start={3}>
            <li>承認</li>
          </Alert.List>
        </Alert.Description>
        <Alert.Actions>
          <Button size="sm">確認</Button>
        </Alert.Actions>
      </Alert.Root>
    </div>
  );
}

/** 左に短い書き方、右に組み立てる書き方 */
function AlertPairs() {
  return (
    <main>
      <div data-pair="本文と role">
        <div>
          <Alert tone="danger" role="alert">
            保存に失敗しました。
          </Alert>
        </div>
        <div>
          <Alert.Root tone="danger" role="alert">
            <Alert.Icon />
            <Alert.Description>保存に失敗しました。</Alert.Description>
          </Alert.Root>
        </div>
      </div>
      <div data-pair="見出しとボタン、アイコンなし">
        <div>
          <Alert
            tone="warning"
            title="期限切れ"
            icon={false}
            actions={<Button size="sm">確認</Button>}
          >
            3 件あります。
          </Alert>
        </div>
        <div>
          <Alert.Root tone="warning">
            <Alert.Title>期限切れ</Alert.Title>
            <Alert.Description>3 件あります。</Alert.Description>
            <Alert.Actions>
              <Button size="sm">確認</Button>
            </Alert.Actions>
          </Alert.Root>
        </div>
      </div>
    </main>
  );
}

function Cards() {
  return (
    <div>
      <Card.Root elevated id="card">
        <Card.Header>
          <Card.Title>見出し</Card.Title>
          <Card.Description>説明</Card.Description>
        </Card.Header>
        <Card.Body>本文</Card.Body>
        <Card.Footer>
          <Button>保存</Button>
        </Card.Footer>
      </Card.Root>
      <Card.Root>
        <Card.Title asChild>
          <h2>h2 の見出し</h2>
        </Card.Title>
      </Card.Root>
    </div>
  );
}

function Shell() {
  const [current, setCurrent] = useState("ホーム");
  const [thread, setThread] = useState(false);
  const bodyRef = useRef(null);
  const item = (name, props) => (
    <Sidebar.MenuItem>
      <Sidebar.MenuButton
        href={`#${name}`}
        current={current === name}
        onClick={(event) => {
          event.preventDefault();
          setCurrent(name);
        }}
        {...props}
      >
        <Sidebar.MenuLabel>{name}</Sidebar.MenuLabel>
      </Sidebar.MenuButton>
    </Sidebar.MenuItem>
  );
  return (
    <AppShell.Root style={{ height: "400px" }}>
      <AppShell.Sidebar>
        <AppShell.Body>
          <Sidebar.Content size="sm">
            <Sidebar.Group>
              {item("ホーム")}
              {item("請求", { unread: true })}
            </Sidebar.Group>
            <Sidebar.Group label="チャンネル">
              {item("全体連絡")}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton asChild unread>
                  <RouterLink to="router" aria-current="page">
                    ルーターのリンク
                  </RouterLink>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            </Sidebar.Group>
          </Sidebar.Content>
        </AppShell.Body>
      </AppShell.Sidebar>
      <AppShell.Main>
        <AppShell.Header>
          <h1>{current}</h1>
          <Button onClick={() => setThread(!thread)}>スレッド</Button>
          <Button
            onClick={() => {
              bodyRef.current.scrollTop = 100;
            }}
          >
            スクロール
          </Button>
        </AppShell.Header>
        <AppShell.Body ref={bodyRef} data-testid="main">
          <div style={{ height: "2000px" }}>本文</div>
        </AppShell.Body>
      </AppShell.Main>
      {thread && (
        <AppShell.Panel aria-label="スレッド">
          <AppShell.Body>返信</AppShell.Body>
        </AppShell.Panel>
      )}
    </AppShell.Root>
  );
}

function Press() {
  const [count, setCount] = useState(0);
  const [failed, setFailed] = useState(false);
  return (
    <main>
      <p>
        <Link asChild>
          <button type="button" onClick={() => setCount(count + 1)}>
            再送信
          </button>
        </Link>
      </p>
      <output data-testid="count">{count}</output>
      <Badge tone={count ? "success" : "neutral"}>{count ? "送信済み" : "未送信"}</Badge>
      <Button onClick={() => setFailed(!failed)}>エラーの切り替え</Button>
      <input aria-label="メモ" />
      {failed && (
        <Alert
          tone="danger"
          role="alert"
          title="失敗"
          actions={<Button onClick={() => setFailed(false)}>閉じる</Button>}
        >
          {count} 回送信しました
        </Alert>
      )}
    </main>
  );
}

export const markup = { Texts, Alerts, AlertPairs, Cards, Shell };
export const scenes = { Press };
