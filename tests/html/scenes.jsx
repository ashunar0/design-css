// 操作がなく、自分の見本を持たないコンポーネントの見本。React 版と Hono 版の HTML の比較に使う
import { Actions } from "#ui/actions";
import { Alert } from "#ui/alert";
import { AppShell } from "#ui/app-shell";
import { Badge } from "#ui/badge";
import { Breadcrumbs } from "#ui/breadcrumbs";
import { Button } from "#ui/button";
import { Card } from "#ui/card";
import { DescriptionList } from "#ui/description-list";
import { Icon } from "#ui/icon";
import { IconButton } from "#ui/icon-button";
import { Link } from "#ui/link";
import { Sidebar } from "#ui/sidebar";
import { Spinner } from "#ui/spinner";
import { Timeline } from "#ui/timeline";
import { VisuallyHidden } from "#ui/visually-hidden";
import { classes, RouterLink } from "./router-link";

const icon = (
  <Icon>
    <svg viewBox="0 0 24 24" strokeWidth="2">
      <path d="M5 12h14" />
    </svg>
  </Icon>
);

export const Texts = () => (
  <div>
    <Badge>標準</Badge>
    <Badge tone="danger" emphasis="outline" size="sm" title="期限切れ" {...classes("own")}>
      期限切れ
    </Badge>
    <Spinner />
    <Spinner size="sm" label="送信中" />
    <Link href="/guide">ご利用ガイド</Link>
    <Link asChild {...classes("slot")}>
      <RouterLink to="help" {...classes("child")}>
        ヘルプ
      </RouterLink>
    </Link>
    <VisuallyHidden>読み上げだけの文</VisuallyHidden>
    <Breadcrumbs>
      <Breadcrumbs.Item href="/">ホーム</Breadcrumbs.Item>
      <Breadcrumbs.Item current>EX-1042</Breadcrumbs.Item>
    </Breadcrumbs>
    <DescriptionList>
      <DescriptionList.Item term={<b>金額</b>} align="center">
        12,000 円
      </DescriptionList.Item>
    </DescriptionList>
    <Timeline aria-label="承認経路">
      <Timeline.Item state="done">申請</Timeline.Item>
      <Timeline.Item state="current">承認中</Timeline.Item>
      <Timeline.Item>未着手</Timeline.Item>
    </Timeline>
  </div>
);

export const Buttons = () => (
  <Actions align="between">
    <Button>保存</Button>
    <Button tone="danger" emphasis="outline" size="sm" disabled tabIndex={-1}>
      削除
    </Button>
    <Button type="submit" loading>
      送信
    </Button>
    <Button asChild>
      <a href="/new">新規作成</a>
    </Button>
    <IconButton label="メニュー" round>
      {icon}
    </IconButton>
  </Actions>
);

export const Alerts = () => (
  <div>
    <Alert tone="info" emphasis="outline" title={<b>見出し</b>} />
    <Alert.Root tone="danger">
      <Alert.Icon>{icon}</Alert.Icon>
      <Alert.Title>確認が必要な項目</Alert.Title>
      <Alert.Description>
        <Alert.List as="ol" start={3}>
          <li>承認</li>
        </Alert.List>
      </Alert.Description>
    </Alert.Root>
  </div>
);

export const Shell = () => (
  <AppShell.Root style={{ height: "24rem", "--own-width": "10px" }}>
    <AppShell.Sidebar>
      <AppShell.Header>デモ</AppShell.Header>
      <AppShell.Body>
        <Sidebar.Content size="sm">
          <Sidebar.Group label="チャンネル">
            <Sidebar.MenuItem>
              <Sidebar.MenuButton href="#" current unread>
                <Sidebar.MenuLabel>全体連絡</Sidebar.MenuLabel>
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          </Sidebar.Group>
        </Sidebar.Content>
      </AppShell.Body>
    </AppShell.Sidebar>
    <AppShell.Main>
      <Card.Root elevated>
        <Card.Header>
          <Card.Title asChild>
            <h2>請求書</h2>
          </Card.Title>
          <Card.Description>今月分</Card.Description>
        </Card.Header>
        <Card.Body>本文</Card.Body>
        <Card.Footer>下端</Card.Footer>
      </Card.Root>
    </AppShell.Main>
    <AppShell.Panel aria-label="スレッド">右の欄</AppShell.Panel>
  </AppShell.Root>
);
