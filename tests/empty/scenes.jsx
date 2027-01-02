// Empty の見本。React 版と Hono 版の両方で使う
import { Button } from "#ui/button";
import { Empty } from "#ui/empty";
import { Icon } from "#ui/icon";
import { classes } from "../html/router-link";

export const Parts = () => (
  <Empty.Root {...classes("own")} id="empty">
    <Empty.Icon>
      <Icon>
        <svg viewBox="0 0 24 24" strokeWidth="2">
          <path d="M5 12h14" />
        </svg>
      </Icon>
    </Empty.Icon>
    <Empty.Title>該当する請求書がありません</Empty.Title>
    <Empty.Description>検索条件を変更してください。</Empty.Description>
    <Empty.Actions>
      <Button emphasis="outline">条件をクリア</Button>
      <Button>新規作成</Button>
    </Empty.Actions>
  </Empty.Root>
);

export const Plain = () => (
  <Empty.Root emphasis="plain">
    <Empty.Title asChild>
      <h4 {...classes("child")}>履歴はありません</h4>
    </Empty.Title>
  </Empty.Root>
);
