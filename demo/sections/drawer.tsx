import { useState, type FormEvent } from "react";
import {
  Button,
  DatePicker,
  DescriptionList,
  Dialog,
  Drawer,
  Field,
  NumberInput,
  RadioGroup,
  Select,
  Sidebar,
  toaster,
} from "@design-css/react";
import { Item } from "../item";

/** 短い内容。Footer がない */
function Summary() {
  return (
    <Drawer.Root>
      <Drawer.Trigger asChild>
        <Button emphasis="outline">請求書の概要</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>請求書の概要</Drawer.Title>
        <Drawer.Description>2026 年 12 月分</Drawer.Description>
        <Drawer.Body>
          <DescriptionList>
            <DescriptionList.Item term="取引先">株式会社サンプル商事</DescriptionList.Item>
            <DescriptionList.Item term="金額">128,000 円</DescriptionList.Item>
            <DescriptionList.Item term="支払期限">2027/01/31</DescriptionList.Item>
          </DescriptionList>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}

const chapters = [
  { label: "はじめに", pages: ["概要", "インストール", "使い方", "対応ブラウザ"] },
  {
    label: "コンポーネント",
    pages: [
      "Alert",
      "Badge",
      "Button",
      "Card",
      "Checkbox",
      "Combobox",
      "DatePicker",
      "Dialog",
      "Drawer",
      "Field",
      "Input",
      "Menu",
      "NumberInput",
      "Pagination",
      "Popover",
      "Select",
      "Sidebar",
      "Table",
      "Tabs",
      "Toast",
      "Tooltip",
    ],
  },
  { label: "その他", pages: ["関数の使い方", "制限と未確認の内容"] },
];

/** 中に Sidebar を置く。項目を押すと閉じる */
function Contents() {
  const [current, setCurrent] = useState("Drawer");
  return (
    <Drawer.Root placement="left">
      <Drawer.Trigger asChild>
        <Button emphasis="outline">目次を開く</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>目次</Drawer.Title>
        <Drawer.Body>
          <Sidebar.Content aria-label="目次">
            {chapters.map(({ label, pages }) => (
              <Sidebar.Group key={label} label={label}>
                {pages.map((page) => (
                  <Sidebar.MenuItem key={page}>
                    <Drawer.CloseTrigger asChild>
                      <Sidebar.MenuButton
                        href="#drawer"
                        current={page === current}
                        onClick={() => setCurrent(page)}
                      >
                        <Sidebar.MenuLabel>{page}</Sidebar.MenuLabel>
                      </Sidebar.MenuButton>
                    </Drawer.CloseTrigger>
                  </Sidebar.MenuItem>
                ))}
              </Sidebar.Group>
            ))}
          </Sidebar.Content>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}

/** 下から開く。中身の高さに合わせる */
function SortOrder() {
  return (
    <Drawer.Root placement="bottom">
      <Drawer.Trigger asChild>
        <Button emphasis="outline">並び順を変更</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Title>並び順</Drawer.Title>
        <Drawer.Body>
          <RadioGroup
            aria-label="並び順"
            defaultValue="due"
            items={[
              { label: "支払期限が近い順", value: "due" },
              { label: "金額が大きい順", value: "amount" },
              { label: "登録が新しい順", value: "created" },
            ]}
          />
        </Drawer.Body>
        <Drawer.Footer>
          <Drawer.CloseTrigger asChild>
            <Button emphasis="outline">キャンセル</Button>
          </Drawer.CloseTrigger>
          <Drawer.CloseTrigger asChild>
            <Button>適用</Button>
          </Drawer.CloseTrigger>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  );
}

const history = Array.from({ length: 24 }, (_, index) => `${24 - index} 回目の変更`);

function History() {
  return (
    <Drawer.Root placement="bottom">
      <Drawer.Trigger asChild>
        <Button emphasis="outline">変更履歴を表示</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>変更履歴</Drawer.Title>
        <Drawer.Body>
          {history.map((text) => (
            <p key={text} className="drawer-text">
              {text}
            </p>
          ))}
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}

/** フォームで Body と Footer を囲む。中から Dialog と通知を開く */
function Expense() {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOpen(false);
    toaster.success({ title: "経費を登録しました" });
  };
  return (
    <Drawer.Root open={open} onOpenChange={(details) => setOpen(details.open)} unmountOnExit>
      <Drawer.Trigger asChild>
        <Button emphasis="outline">経費を登録</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>経費の登録</Drawer.Title>
        <Drawer.Description>登録した経費は、承認者に通知されます。</Drawer.Description>
        <form onSubmit={submit}>
          <Drawer.Body className="stretch">
            <Field.Root>
              <Field.Label>件名</Field.Label>
              <Field.Input name="title" defaultValue="展示会の交通費" />
            </Field.Root>
            <Field.Root>
              <Field.Label>経費の区分</Field.Label>
              <Select
                name="category"
                items={["交通費", "宿泊費", "会議費", "消耗品費"]}
                defaultValue="交通費"
              />
            </Field.Root>
            <Field.Root>
              <Field.Label>経費の金額</Field.Label>
              <NumberInput name="amount" unit="円" defaultValue="12800" />
            </Field.Root>
            <Field.Root>
              <Field.Label>申請の理由</Field.Label>
              <Field.Textarea name="reason" rows={5} />
            </Field.Root>
            <Field.Root>
              <Field.Label>備考</Field.Label>
              <Field.Textarea name="note" rows={5} />
            </Field.Root>
            <Field.Root>
              <Field.Label>利用日</Field.Label>
              <DatePicker.Root name="date" defaultValue={["2026-12-28"]}>
                <DatePicker.Control>
                  <DatePicker.Input />
                  <DatePicker.Trigger />
                </DatePicker.Control>
                <DatePicker.Content />
              </DatePicker.Root>
            </Field.Root>
          </Drawer.Body>
          <Drawer.Footer>
            <Button emphasis="outline" onClick={() => setConfirming(true)}>
              入力内容を破棄
            </Button>
            <Button type="submit">登録</Button>
          </Drawer.Footer>
        </form>
        <Dialog.Root
          role="alertdialog"
          open={confirming}
          onOpenChange={(details) => setConfirming(details.open)}
        >
          <Dialog.Content>
            <Dialog.Title>入力内容を破棄しますか？</Dialog.Title>
            <Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <Button emphasis="outline">キャンセル</Button>
              </Dialog.CloseTrigger>
              <Dialog.CloseTrigger asChild>
                <Button tone="danger" onClick={() => setOpen(false)}>
                  破棄
                </Button>
              </Dialog.CloseTrigger>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>
      </Drawer.Content>
    </Drawer.Root>
  );
}

/** Body を使わない。全体がスクロールする */
function Policy() {
  return (
    <Drawer.Root>
      <Drawer.Trigger asChild>
        <Button emphasis="outline">個人情報の取り扱いを表示</Button>
      </Drawer.Trigger>
      <Drawer.Content>
        <Drawer.CloseButton />
        <Drawer.Title>個人情報の取り扱い</Drawer.Title>
        {Array.from({ length: 12 }, (_, index) => (
          <p key={index} className="dialog-body">
            第{index + 1}条
            当社は、利用者の個人情報を、本サービスの提供と、お問い合わせへの回答のために利用します。
          </p>
        ))}
        <Drawer.Footer>
          <Drawer.CloseTrigger asChild>
            <Button>閉じる</Button>
          </Drawer.CloseTrigger>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  );
}

export function DrawerSection() {
  return (
    <section id="drawer">
      <h2>Drawer</h2>
      <Item title="標準">
        <div className="row">
          <Summary />
        </div>
      </Item>
      <Item title='placement="left"、Sidebar'>
        <div className="row">
          <Contents />
        </div>
      </Item>
      <Item title='placement="bottom"'>
        <div className="row">
          <SortOrder />
          <History />
        </div>
      </Item>
      <Item title="フォーム">
        <div className="row">
          <Expense />
        </div>
      </Item>
      <Item title="Body を使わない長い内容">
        <div className="row">
          <Policy />
        </div>
      </Item>
    </section>
  );
}
