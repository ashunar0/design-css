import { useState } from "react";
import {
  Button,
  Card,
  Dialog,
  Field,
  Icon,
  Input,
  SegmentGroup,
  VisuallyHidden,
  type InputSize,
} from "@design-css/react";
import { check, search } from "../icons";
import { Item } from "../item";

const views = [
  { label: "一覧", value: "list" },
  { label: "カード", value: "card" },
  { label: "カレンダー", value: "calendar" },
];
const statuses = [
  { label: "すべて", value: "all" },
  { label: "承認待ち（経理部）", value: "waiting" },
  { label: "差し戻し", value: "returned" },
  { label: "支払い済み（振込）", value: "paid" },
  { label: "取り消し", value: "canceled" },
];
const sizes: InputSize[] = ["xs", "sm", "md", "lg"];

function Controlled() {
  const [view, setView] = useState("card");
  return (
    <>
      <SegmentGroup
        aria-label="表示（使う側が持つ）"
        items={views}
        value={view}
        onChange={(event) => setView(event.target.value)}
      />
      <p className="note">値: {view}</p>
    </>
  );
}

function FormSample() {
  const [result, setResult] = useState("");
  return (
    <form
      className="stretch"
      onSubmit={(event) => {
        event.preventDefault();
        setResult(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
    >
      <Field.Root required>
        <Field.Label>
          税の端数処理
          <Field.RequiredIndicator />
        </Field.Label>
        <SegmentGroup
          name="rounding"
          items={[
            { label: "切り捨て", value: "floor" },
            { label: "四捨五入", value: "round" },
            { label: "切り上げ", value: "ceil" },
          ]}
        />
        <Field.HelperText>次回の請求から反映されます。</Field.HelperText>
      </Field.Root>
      <div>
        <Button type="submit">送信</Button>{" "}
        <Button type="reset" emphasis="outline">
          リセット
        </Button>
      </div>
      <output>{result}</output>
    </form>
  );
}

export function SegmentGroupSection() {
  return (
    <section id="segment-group">
      <h2>SegmentGroup</h2>
      <Item title="標準">
        <div className="stretch">
          <SegmentGroup label="表示" items={views} defaultValue="list" />
          <Controlled />
        </div>
      </Item>
      <Item title="size: xs / sm / md / lg（Input・Button と並べる）">
        <div className="stretch">
          {sizes.map((size) => (
            <div className="row" key={size}>
              <SegmentGroup
                aria-label={`表示（${size}）`}
                size={size}
                items={views.slice(0, 2)}
                defaultValue="list"
              />
              <Input className="narrow" aria-label={`検索（${size}）`} size={size} />
              <Button size={size} emphasis="outline">
                出力
              </Button>
            </div>
          ))}
        </div>
      </Item>
      <Item title="アイコン">
        <SegmentGroup
          aria-label="表示（アイコン）"
          items={[
            {
              value: "check",
              label: (
                <>
                  <Icon>{check}</Icon>確認済み
                </>
              ),
            },
            {
              value: "search",
              label: (
                <>
                  <Icon>{search}</Icon>
                  <VisuallyHidden>検索結果</VisuallyHidden>
                </>
              ),
            },
          ]}
          defaultValue="check"
        />
      </Item>
      <Item title="状態">
        <div className="fields">
          <SegmentGroup label="disabled" items={views} defaultValue="list" disabled />
          <SegmentGroup
            label="項目の disabled"
            items={views.map((view, index) => ({ ...view, disabled: index === 2 }))}
            defaultValue="list"
          />
          <SegmentGroup label="readOnly" items={views} defaultValue="list" readOnly />
          <Field.Root invalid>
            <Field.Label>未選択のエラー</Field.Label>
            <SegmentGroup items={views} />
            <Field.ErrorText>表示を選択してください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
      <Item title="長い文字（横にスクロール）">
        <SegmentGroup label="状態" items={statuses} defaultValue="returned" />
      </Item>
      <Item title="幅を広げる">
        <SegmentGroup.Root aria-label="期間" defaultValue="month">
          <SegmentGroup.Control style={{ width: "100%" }}>
            {["日", "週", "月"].map((label, index) => (
              <SegmentGroup.Item key={label} value={["day", "week", "month"][index]!}>
                <SegmentGroup.ItemControl />
                <SegmentGroup.ItemText>{label}</SegmentGroup.ItemText>
              </SegmentGroup.Item>
            ))}
          </SegmentGroup.Control>
        </SegmentGroup.Root>
      </Item>
      <Item title="送信とリセット">
        <FormSample />
      </Item>
      <Item title="Card と Dialog の中">
        <div className="stretch">
          <Card.Root>
            <Card.Title>請求書</Card.Title>
            <SegmentGroup aria-label="表示（Card）" items={statuses} defaultValue="all" />
          </Card.Root>
          <div className="row">
            <Dialog.Root>
              <Dialog.Trigger asChild>
                <Button emphasis="outline">表示を設定</Button>
              </Dialog.Trigger>
              <Dialog.Content>
                <Dialog.CloseButton />
                <Dialog.Title>表示の設定</Dialog.Title>
                <Dialog.Body>
                  <SegmentGroup label="状態（Dialog）" items={statuses} defaultValue="all" />
                </Dialog.Body>
              </Dialog.Content>
            </Dialog.Root>
          </div>
        </div>
      </Item>
    </section>
  );
}
