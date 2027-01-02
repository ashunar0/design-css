// HoverCard の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Dialog } from "#ui/dialog";
import { HoverCard } from "#ui/hover-card";
import { Tooltip } from "#ui/tooltip";

const Member = ({ name, ...props }) => (
  <HoverCard.Root openDelay={0} closeDelay={100} {...props}>
    <HoverCard.Trigger href="#member">{name}</HoverCard.Trigger>
    <HoverCard.Content aria-label={`${name}の情報`}>
      <p>経理部</p>
      <a href="#mail">{name}にメール</a>
    </HoverCard.Content>
  </HoverCard.Root>
);

export const Basic = () => (
  <main style={{ height: "24rem", padding: "3rem" }}>
    <button>前のボタン</button>
    <Member name="佐藤" />
    <div style={{ height: "8rem" }} />
    <Member name="鈴木" />
  </main>
);

/** 離れてから 1.5 秒で閉じる */
export const Delayed = () => (
  <main style={{ height: "24rem", padding: "3rem" }}>
    <Member name="佐藤" closeDelay={1500} />
  </main>
);

export const InDialog = () => (
  <Dialog.Root defaultOpen>
    <Dialog.Content>
      <Dialog.Title>承認者</Dialog.Title>
      <button>前のボタン</button>
      <Member name="佐藤" />
    </Dialog.Content>
  </Dialog.Root>
);

/** 中に Tooltip を置く */
export const WithTooltip = () => (
  <main style={{ height: "24rem", padding: "3rem" }}>
    <HoverCard.Root openDelay={0} closeDelay={100}>
      <HoverCard.Trigger href="#member">佐藤</HoverCard.Trigger>
      <HoverCard.Content>
        <Tooltip.Root openDelay={0} closeDelay={0}>
          <Tooltip.Trigger>コピー</Tooltip.Trigger>
          <Tooltip.Content>メールアドレスをコピー</Tooltip.Content>
        </Tooltip.Root>
      </HoverCard.Content>
    </HoverCard.Root>
  </main>
);

/** 開閉を使う側が持つ */
export function Controlled() {
  const [open, setOpen] = useState(false);
  return (
    <main style={{ height: "24rem", padding: "3rem" }}>
      <Member name="佐藤" open={open} onOpenChange={(details) => setOpen(details.open)} />
      <output>{open ? "表示中" : "非表示"}</output>
    </main>
  );
}
