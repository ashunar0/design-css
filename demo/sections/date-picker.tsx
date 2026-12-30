import { useState, type ReactNode } from "react";
import {
  Button,
  DatePicker,
  Dialog,
  Field,
  type DatePickerRootProps,
  type InputSize,
} from "@design-css/react";
import { Item } from "../item";

/** label は、Field の外で使うときの名前 */
export function DemoDatePicker({ label, ...props }: DatePickerRootProps & { label?: string }) {
  return (
    <DatePicker.Root {...props}>
      {label && <DatePicker.Label>{label}</DatePicker.Label>}
      <DatePicker.Control>
        <DatePicker.Input />
        {props.selectionMode === "range" && (
          <>
            <DatePicker.RangeSeparator />
            <DatePicker.Input index={1} />
          </>
        )}
        <DatePicker.Trigger />
      </DatePicker.Control>
      <DatePicker.Content />
    </DatePicker.Root>
  );
}

function Controlled() {
  const [value, setValue] = useState(["2026-12-28"]);
  return (
    <Field.Root>
      <Field.Label>請求日</Field.Label>
      <DemoDatePicker value={value} onValueChange={(details) => setValue(details.value)} />
      <Field.HelperText>
        値: <span data-testid="controlled">{JSON.stringify(value)}</span>
      </Field.HelperText>
    </Field.Root>
  );
}

/** 送信とリセット */
function FormSample({ children, id }: { children: ReactNode; id: string }) {
  const [result, setResult] = useState("");
  return (
    <form
      className="stretch"
      data-testid={id}
      onSubmit={(event) => {
        event.preventDefault();
        setResult(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
    >
      {children}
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

export function DatePickerSection() {
  return (
    <section id="date-picker">
      <h2>DatePicker</h2>
      <Item title="1 日の選択">
        <div className="stretch">
          <Controlled />
          <Field.Root>
            <Field.Label>支払期限</Field.Label>
            <DemoDatePicker />
          </Field.Root>
        </div>
      </Item>
      <Item title="期間の選択">
        <div className="stretch">
          <Field.Root>
            <Field.Label>請求期間</Field.Label>
            <DemoDatePicker selectionMode="range" defaultValue={["2026-12-08", "2026-12-24"]} />
          </Field.Root>
          <Field.Root>
            <Field.Label>対象期間</Field.Label>
            <DemoDatePicker selectionMode="range" />
          </Field.Root>
        </div>
      </Item>
      <Item title="size: xs / sm / md / lg">
        <div className="stretch">
          {(["xs", "sm", "md", "lg"] satisfies InputSize[]).map((size) => (
            <DemoDatePicker key={size} size={size} label={size} defaultValue={["2026-12-28"]} />
          ))}
        </div>
      </Item>
      <Item title="無効・読み取り専用・エラー">
        <div className="stretch">
          <Field.Root disabled>
            <Field.Label>無効</Field.Label>
            <DemoDatePicker defaultValue={["2026-12-28"]} />
          </Field.Root>
          <Field.Root readOnly>
            <Field.Label>読み取り専用</Field.Label>
            <DemoDatePicker selectionMode="range" defaultValue={["2026-12-08", "2026-12-24"]} />
          </Field.Root>
          <Field.Root invalid required>
            <Field.Label>
              検収日
              <Field.RequiredIndicator />
            </Field.Label>
            <DemoDatePicker />
            <Field.ErrorText>検収日を入力してください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
      <Item title="選択できる範囲">
        <div className="stretch">
          <Field.Root>
            <Field.Label>納品日</Field.Label>
            <DemoDatePicker min="2026-11-15" max="2027-01-10" defaultValue={["2026-12-28"]} />
            <Field.HelperText>2026/11/15 から 2027/01/10 まで</Field.HelperText>
          </Field.Root>
          <Field.Root>
            <Field.Label>旧契約の納品日</Field.Label>
            <DemoDatePicker min="2026-11-15" max="2027-01-10" defaultValue={["2026-09-30"]} />
            <Field.HelperText>最初の値が範囲の外にある場合</Field.HelperText>
          </Field.Root>
        </div>
      </Item>
      <Item title="フォーム">
        <FormSample id="date-form">
          <Field.Root required>
            <Field.Label>
              発行日
              <Field.RequiredIndicator />
            </Field.Label>
            <DemoDatePicker name="issued" defaultValue={["2026-12-01"]} />
          </Field.Root>
          <Field.Root>
            <Field.Label>集計期間</Field.Label>
            <DemoDatePicker name="period" selectionMode="range" />
          </Field.Root>
        </FormSample>
      </Item>
      <Item title="Dialog の中">
        <Dialog.Root>
          <Dialog.Trigger asChild>
            <Button emphasis="outline">日付の変更</Button>
          </Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Title>日付の変更</Dialog.Title>
            <Dialog.Body className="stretch">
              <Field.Root>
                <Field.Label>変更後の日付</Field.Label>
                <DemoDatePicker defaultValue={["2026-12-28"]} />
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <Button>閉じる</Button>
              </Dialog.CloseTrigger>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>
      </Item>
    </section>
  );
}
