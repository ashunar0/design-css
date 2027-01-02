import { Accordion, Button, Card, Dialog, Input } from "@design-css/react";
import { Item } from "../item";

const questions = [
  ["締め日はいつですか", "毎月 25 日です。土日と祝日の場合は、前の営業日になります。"],
  [
    "領収書の添付がない場合はどうなりますか",
    "経理部で確認したあと、差し戻します。紛失した場合は、理由を備考に入力してください。",
  ],
  ["申請を取り消せますか", "承認の前であれば、申請者が取り消せます。"],
] as const;

function Faq({ multiple, defaultValue }: { multiple?: boolean; defaultValue: string[] }) {
  return (
    <Accordion.Root multiple={multiple} defaultValue={defaultValue}>
      {questions.map(([title, body], index) => (
        <Accordion.Item key={title} value={String(index)}>
          <Accordion.ItemTrigger>{title}</Accordion.ItemTrigger>
          <Accordion.ItemContent>{body}</Accordion.ItemContent>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

export function AccordionSection() {
  return (
    <section id="accordion">
      <h2>Accordion</h2>
      <Item title="標準（1 つだけ開く）">
        <Faq defaultValue={["0"]} />
      </Item>
      <Item title="multiple">
        <Faq multiple defaultValue={["0", "1"]} />
      </Item>
      <Item title="無効と長い文字">
        <Accordion.Root defaultValue={["long"]}>
          <Accordion.Item value="disabled" disabled>
            <Accordion.ItemTrigger>承認経路（閲覧の権限がありません）</Accordion.ItemTrigger>
            <Accordion.ItemContent>表示されない</Accordion.ItemContent>
          </Accordion.Item>
          <Accordion.Item value="long">
            <Accordion.ItemTrigger>
              <h3>
                適格請求書発行事業者の登録番号が確認できない取引先への支払いと、仕入税額控除の経過措置について、経理部が確認する内容と手順
              </h3>
            </Accordion.ItemTrigger>
            <Accordion.ItemContent>
              <p className="flush">
                2026-expense-approval-route-for-the-tokyo-office-and-the-osaka-branch-office-final-version.pdf
              </p>
              <Input aria-label="備考" placeholder="備考" />
            </Accordion.ItemContent>
          </Accordion.Item>
        </Accordion.Root>
      </Item>
      <Item title="Card の中">
        <Card.Root>
          <Card.Title>よくある質問</Card.Title>
          <Faq defaultValue={["1"]} />
        </Card.Root>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">ヘルプを表示</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.CloseButton />
              <Dialog.Title>ヘルプ</Dialog.Title>
              <Dialog.Body>
                <Faq defaultValue={[]} />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
    </section>
  );
}
