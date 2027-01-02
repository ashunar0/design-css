import { useState } from "react";
import {
  Button,
  Card,
  Dialog,
  Field,
  PinInput,
  type InputSize,
  type PinInputProps,
} from "@design-css/react";
import { Item } from "../item";

function Controlled({ label, ...props }: PinInputProps & { label: string }) {
  const [value, setValue] = useState("123");
  const [completed, setCompleted] = useState("");
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <PinInput
        {...props}
        value={value}
        onValueChange={(details) => setValue(details.value)}
        onValueComplete={(details) => setCompleted(details.value)}
      />
      <Field.HelperText>
        値: {JSON.stringify(value)} / 入力完了: {JSON.stringify(completed)}
      </Field.HelperText>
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
          認証コード
          <Field.RequiredIndicator />
        </Field.Label>
        <PinInput name="code" />
        <Field.HelperText>SMS で届いた 6 桁の数字を入力してください。</Field.HelperText>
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

export const PinInputSection = () => (
  <section id="pin-input">
    <h2>PinInput</h2>
    <Item title="標準">
      <Controlled label="認証コード" />
    </Item>
    <Item title="size: xs / sm / md / lg">
      <div className="stretch">
        {sizes.map((size) => (
          <PinInput key={size} size={size} length={4} aria-label={size} defaultValue="1234" />
        ))}
      </div>
    </Item>
    <Item title="英数字・伏せ字・8 桁">
      <div className="stretch">
        <PinInput aria-label="招待コード" type="alphanumeric" defaultValue="A1b2" />
        <PinInput aria-label="暗証番号" mask length={4} defaultValue="1234" />
        <PinInput aria-label="8 桁" length={8} defaultValue="12345678" />
      </div>
    </Item>
    <Item title="状態">
      <div className="stretch">
        <PinInput aria-label="無効" disabled defaultValue="123456" />
        <PinInput aria-label="読み取り専用" readOnly defaultValue="123456" />
        <Field.Root invalid>
          <Field.Label>エラー</Field.Label>
          <PinInput defaultValue="123456" />
          <Field.ErrorText>認証コードが正しくありません。</Field.ErrorText>
        </Field.Root>
      </div>
    </Item>
    <Item title="送信とリセット">
      <FormSample />
    </Item>
    <Item title="Card と Dialog の中">
      <div className="stretch">
        <Card.Root>
          <Card.Body>
            <Controlled label="認証コード（Card）" length={8} />
          </Card.Body>
        </Card.Root>
        <div>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">認証コードを入力</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.CloseButton />
              <Dialog.Title>認証コードの入力</Dialog.Title>
              <Dialog.Body>
                <Controlled label="認証コード（Dialog）" />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </div>
    </Item>
  </section>
);
