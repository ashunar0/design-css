// Tooltip の見本。React 版と Hono 版の両方で使う
import { Tooltip } from "#ui/tooltip";

const Item = ({ children, content, ...props }) => (
  <Tooltip.Root openDelay={0} closeDelay={0}>
    <Tooltip.Trigger {...props}>{children}</Tooltip.Trigger>
    <Tooltip.Content>{content}</Tooltip.Content>
  </Tooltip.Root>
);

export const Basic = () => (
  <main style={{ height: "40rem", padding: "6rem" }}>
    <button>前のボタン</button>
    <Item content="合計を計算し直します。">再計算</Item>
    <Item aria-label="削除" content="削除">
      ×
    </Item>
  </main>
);

/** 離れてから 300 ミリ秒で閉じる */
export const Delayed = () => (
  <main style={{ height: "40rem", padding: "6rem" }}>
    <Tooltip.Root openDelay={0} closeDelay={300}>
      <Tooltip.Trigger>再計算</Tooltip.Trigger>
      <Tooltip.Content>合計を計算し直します。</Tooltip.Content>
    </Tooltip.Root>
  </main>
);
