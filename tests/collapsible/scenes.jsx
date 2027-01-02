// Collapsible の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Collapsible } from "#ui/collapsible";
import { Input } from "#ui/input";
import { classes } from "../html/router-link";

export const Basic = () => (
  <main>
    <Collapsible.Root {...classes("own")} id="basic">
      <Collapsible.Trigger>詳細条件</Collapsible.Trigger>
      <Collapsible.Content>
        <p id="inside">申請者と申請日</p>
        <Input aria-label="申請者" />
      </Collapsible.Content>
    </Collapsible.Root>
  </main>
);

export const States = () => (
  <main>
    <Collapsible.Root defaultOpen>
      <Collapsible.Trigger>開いた状態</Collapsible.Trigger>
      <Collapsible.Content>開いた中身</Collapsible.Content>
    </Collapsible.Root>
    <Collapsible.Root disabled>
      <Collapsible.Trigger>無効</Collapsible.Trigger>
      <Collapsible.Content>
        <p id="denied">無効の中身</p>
      </Collapsible.Content>
    </Collapsible.Root>
  </main>
);

/** 使う側が開閉を持つ。「固定」は、変更を受け取っても開かない */
export const Controlled = () => {
  const [open, setOpen] = useState(false);
  const [calls, setCalls] = useState(0);
  return (
    <main>
      <button type="button" onClick={() => setOpen(!open)}>
        外のボタン
      </button>
      <Collapsible.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Collapsible.Trigger>連動</Collapsible.Trigger>
        <Collapsible.Content>連動の中身</Collapsible.Content>
      </Collapsible.Root>
      <Collapsible.Root open={false} onOpenChange={() => setCalls(calls + 1)}>
        <Collapsible.Trigger>固定</Collapsible.Trigger>
        <Collapsible.Content>
          <p id="fixed">固定の中身</p>
        </Collapsible.Content>
      </Collapsible.Root>
      <output>{calls}</output>
    </main>
  );
};

/** 行の中にリンクを置く */
export const WithLink = () => (
  <main>
    <Collapsible.Root>
      <Collapsible.Trigger>
        <h3>
          変更履歴 <a href="#guide">ご利用ガイド</a>
        </h3>
      </Collapsible.Trigger>
      <Collapsible.Content>履歴</Collapsible.Content>
    </Collapsible.Root>
  </main>
);
