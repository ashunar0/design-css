import { useState } from "react";
import { Button, Card, Checkbox, Collapsible, Dialog, Field } from "@design-css/react";
import { Item } from "../item";

const long =
  "適格請求書発行事業者の登録番号が確認できない取引先への支払いと、仕入税額控除の経過措置";

function Conditions() {
  return (
    <div className="stretch" style={{ gap: "1rem" }}>
      <Field.Root>
        <Field.Label>申請者</Field.Label>
        <Field.Input />
      </Field.Root>
      <Checkbox>差し戻された申請を含む</Checkbox>
    </div>
  );
}

function Controlled() {
  const [open, setOpen] = useState(true);
  return (
    <div className="stack">
      <Button emphasis="outline" size="sm" onClick={() => setOpen(!open)}>
        {open ? "補足を非表示" : "補足を表示"}
      </Button>
      <Collapsible.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Collapsible.Trigger>補足</Collapsible.Trigger>
        <Collapsible.Content>締め日は毎月 25 日です。</Collapsible.Content>
      </Collapsible.Root>
    </div>
  );
}

export function CollapsibleSection() {
  return (
    <section id="collapsible">
      <h2>Collapsible</h2>
      <Item title="標準">
        <Collapsible.Root>
          <Collapsible.Trigger>詳細条件</Collapsible.Trigger>
          <Collapsible.Content>
            <Conditions />
          </Collapsible.Content>
        </Collapsible.Root>
      </Item>
      <Item title="開いた状態">
        <Collapsible.Root defaultOpen>
          <Collapsible.Trigger>詳細条件</Collapsible.Trigger>
          <Collapsible.Content>
            <Conditions />
          </Collapsible.Content>
        </Collapsible.Root>
      </Item>
      <Item title="open を指定">
        <Controlled />
      </Item>
      <Item title="無効">
        <Collapsible.Root disabled>
          <Collapsible.Trigger>詳細条件</Collapsible.Trigger>
          <Collapsible.Content>表示されない</Collapsible.Content>
        </Collapsible.Root>
      </Item>
      <Item title="長い文字と見出し">
        <div className="narrow">
          <Collapsible.Root defaultOpen>
            <Collapsible.Trigger>
              <h4>{long}</h4>
            </Collapsible.Trigger>
            <Collapsible.Content>
              2026-expense-approval-route-for-the-tokyo-office-and-the-osaka-branch-office.pdf
            </Collapsible.Content>
          </Collapsible.Root>
        </div>
      </Item>
      <Item title="Card の中">
        <Card.Root>
          <Card.Title>請求書 INV-1042</Card.Title>
          <Collapsible.Root defaultOpen>
            <Collapsible.Trigger>変更履歴</Collapsible.Trigger>
            <Collapsible.Content>2026 年 12 月 10 日に金額を変更</Collapsible.Content>
          </Collapsible.Root>
        </Card.Root>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">申請を検索</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>申請を検索</Dialog.Title>
              <Dialog.Body>
                <Collapsible.Root>
                  <Collapsible.Trigger>詳細条件</Collapsible.Trigger>
                  <Collapsible.Content>
                    <Conditions />
                  </Collapsible.Content>
                </Collapsible.Root>
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
    </section>
  );
}
