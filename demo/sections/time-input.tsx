import { useState } from "react";
import {
  Button,
  Card,
  Dialog,
  Field,
  Fieldset,
  TimeInput,
  type InputSize,
  type TimeInputProps,
} from "@design-css/react";
import { Item } from "../item";
import { DemoDatePicker } from "./date-picker";

function Controlled({
  label,
  initial = "",
  ...props
}: TimeInputProps & { label: string; initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <TimeInput {...props} value={value} onValueChange={(details) => setValue(details.value)} />
      <Field.HelperText>値: {JSON.stringify(value)}</Field.HelperText>
    </Field.Root>
  );
}

const DateTime = () => (
  <Fieldset.Root>
    <Fieldset.Legend>公開日時</Fieldset.Legend>
    <div className="row">
      <Field.Root>
        <Field.Label>日付</Field.Label>
        <DemoDatePicker name="date" defaultValue={["2026-12-28"]} />
      </Field.Root>
      <Field.Root>
        <Field.Label>時刻</Field.Label>
        <TimeInput name="time" defaultValue="09:30" />
      </Field.Root>
    </div>
  </Fieldset.Root>
);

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
          開始時刻
          <Field.RequiredIndicator />
        </Field.Label>
        <TimeInput name="start" min="09:00" max="18:00" />
        <Field.HelperText>9:00〜18:00 の間で入力してください。</Field.HelperText>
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

export const TimeInputSection = () => (
  <section id="time-input">
    <h2>TimeInput</h2>
    <Item title="標準">
      <div className="stretch">
        <Controlled label="開始時刻" initial="09:30" />
        <Controlled label="終了時刻" />
      </div>
    </Item>
    <Item title="日付と並べる">
      <DateTime />
    </Item>
    <Item title="size: xs / sm / md / lg">
      <div className="row">
        {sizes.map((size) => (
          <TimeInput key={size} size={size} aria-label={size} defaultValue="09:30" />
        ))}
      </div>
    </Item>
    <Item title="状態">
      <div className="stretch">
        <TimeInput aria-label="無効" disabled defaultValue="09:30" />
        <TimeInput aria-label="読み取り専用" readOnly defaultValue="09:30" />
        <Field.Root invalid>
          <Field.Label>エラー</Field.Label>
          <TimeInput defaultValue="23:00" />
          <Field.ErrorText>18:00 以前の時刻を入力してください。</Field.ErrorText>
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
            <DateTime />
          </Card.Body>
        </Card.Root>
        <div>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">公開日時を設定</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>公開日時の設定</Dialog.Title>
              <Dialog.Body>
                <DateTime />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </div>
    </Item>
  </section>
);
