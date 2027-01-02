import { useState } from "react";
import {
  Button,
  Card,
  Dialog,
  Field,
  Input,
  TagsInput,
  type InputSize,
  type TagsInputProps,
} from "@design-css/react";
import { Item } from "../item";

function Controlled({
  label,
  initial,
  ...props
}: TagsInputProps & { label: string; initial: string[] }) {
  const [value, setValue] = useState(initial);
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <TagsInput {...props} value={value} onValueChange={(details) => setValue(details.value)} />
      <Field.HelperText>値: {JSON.stringify(value)}</Field.HelperText>
    </Field.Root>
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
          送信先
          <Field.RequiredIndicator />
        </Field.Label>
        <TagsInput name="to" inputMode="email" placeholder="メールアドレス" max={3} />
        <Field.HelperText>3 件まで追加できます。</Field.HelperText>
      </Field.Root>
      <div className="row">
        <Button type="submit">送信</Button>
        <Button type="reset" emphasis="outline">
          リセット
        </Button>
      </div>
      <output>{result}</output>
    </form>
  );
}

const sizes: InputSize[] = ["xs", "sm", "md", "lg"];
const long = [
  "経理部",
  "株式会社サンプル商事 東日本営業本部 第二営業部 契約管理グループ",
  "至急",
  "2026 年度",
  "差し戻し",
];

export const TagsInputSection = () => (
  <section id="tags-input">
    <h2>TagsInput</h2>
    <Item title="標準">
      <div className="stretch">
        <Controlled label="キーワード" initial={["請求書", "経費"]} />
        <Controlled label="未入力" initial={[]} placeholder="例: 請求書" />
      </div>
    </Item>
    <Item title="size: xs / sm / md / lg（Input と並べる）">
      <div className="stretch">
        {sizes.map((size) => (
          <div key={size} className="stretch">
            <Input size={size} aria-label={`Input ${size}`} defaultValue="入力欄" />
            <TagsInput size={size} aria-label={`空 ${size}`} placeholder="キーワード" />
            <TagsInput size={size} aria-label={size} defaultValue={["請求書", "経費"]} />
          </div>
        ))}
      </div>
    </Item>
    <Item title="状態">
      <div className="stretch">
        <TagsInput aria-label="無効" disabled defaultValue={["請求書", "経費"]} />
        <TagsInput aria-label="読み取り専用" readOnly defaultValue={["請求書", "経費"]} />
        <Field.Root invalid>
          <Field.Label>エラー</Field.Label>
          <TagsInput defaultValue={["請求書"]} />
          <Field.ErrorText>キーワードを 2 件以上入力してください。</Field.ErrorText>
        </Field.Root>
      </div>
    </Item>
    <Item title="長い文字">
      <TagsInput aria-label="長い文字" defaultValue={long} />
    </Item>
    <Item title="送信とリセット">
      <FormSample />
    </Item>
    <Item title="Card と Dialog の中">
      <div className="stretch">
        <Card.Root>
          <Card.Body>
            <Controlled label="キーワード（Card）" initial={long.slice(0, 3)} />
          </Card.Body>
        </Card.Root>
        <div>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">キーワードを編集</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.CloseButton />
              <Dialog.Title>キーワードの編集</Dialog.Title>
              <Dialog.Body>
                <Controlled label="キーワード（Dialog）" initial={long} />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </div>
    </Item>
  </section>
);
