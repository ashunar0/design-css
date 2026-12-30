/** @jsxImportSource hono/jsx */
import type { Child } from "hono/jsx";
import { computed, signal, type ReadonlySignal, type Signal } from "hono/jsx/signal";
import { focusFirstInvalid } from "@design-css/hono/functions";
import {
  Button,
  Combobox,
  DatePicker,
  Dialog,
  Field,
  NumberInput,
  RadioGroup,
  Switch,
} from "@design-css/hono";
import { clients, methods } from "../invoices/data";
import { editing, save } from "./state";

type Errors = Partial<Record<"client" | "issued" | "due" | "amount", string>>;

function validate(values: {
  client: string | null;
  issued?: string;
  due?: string;
  amount: string;
}): Errors {
  const errors: Errors = {};
  if (!values.client) errors.client = "取引先を選択してください。";
  if (!values.issued) errors.issued = "請求日を入力してください。";
  if (!values.due) errors.due = "支払期限を入力してください。";
  else if (values.issued && values.due < values.issued)
    errors.due = "請求日以降の日付を入力してください。";
  if (!/^[1-9]\d*$/.test(values.amount)) errors.amount = "1 以上の整数を入力してください。";
  return errors;
}

function RequiredField({
  label,
  error,
  children,
}: {
  label: string;
  error: ReadonlySignal<string | undefined>;
  children: Child;
}) {
  return (
    <Field.Root required invalid={computed(() => error.value !== undefined)}>
      <Field.Label>
        {label}
        <Field.RequiredIndicator />
      </Field.Label>
      {children}
      <Field.ErrorText>{error}</Field.ErrorText>
    </Field.Root>
  );
}

function DateInput({ value }: { value: Signal<string[]> }) {
  return (
    <DatePicker.Root value={value} onValueChange={(details) => (value.value = details.value)}>
      <DatePicker.Control>
        <DatePicker.Input />
        <DatePicker.Trigger />
      </DatePicker.Control>
      <DatePicker.Content />
    </DatePicker.Root>
  );
}

/** 開くたびに作り直されるので、最初の値は開いたときの請求書になる */
export function EditForm() {
  const invoice = editing.peek();
  const client = signal<string | null>(invoice.client || null);
  const issued = signal([invoice.issued]);
  const due = signal([invoice.due]);
  const amount = signal(String(invoice.amount));
  const method = signal(invoice.method);
  const memo = signal(invoice.memo);
  const mail = signal(invoice.mail);
  const errors = signal<Errors>({});
  const saving = signal(false);

  const submit = async (event: Event) => {
    event.preventDefault();
    if (saving.value) return;
    const values = {
      client: client.value,
      issued: issued.value[0],
      due: due.value[0],
      amount: amount.value,
    };
    errors.value = validate(values);
    if (Object.keys(errors.value).length > 0)
      return focusFirstInvalid(event.currentTarget as HTMLFormElement);
    saving.value = true;
    await save({
      ...invoice,
      client: values.client!,
      issued: values.issued!,
      due: values.due!,
      amount: Number(values.amount),
      method: method.value,
      memo: memo.value,
      mail: mail.value,
    });
  };

  return (
    <form novalidate onSubmit={submit}>
      <div class="edit-fields">
        <RequiredField label="取引先" error={computed(() => errors.value.client)}>
          <Combobox
            items={clients}
            keywords={(client) => client.kana}
            value={client}
            onValueChange={({ value }) => (client.value = value)}
            placeholder="取引先を検索"
          />
        </RequiredField>
        <div class="edit-dates">
          <RequiredField label="請求日" error={computed(() => errors.value.issued)}>
            <DateInput value={issued} />
          </RequiredField>
          <RequiredField label="支払期限" error={computed(() => errors.value.due)}>
            <DateInput value={due} />
          </RequiredField>
        </div>
        <RequiredField label="金額" error={computed(() => errors.value.amount)}>
          <NumberInput
            unit="円"
            min={1}
            value={amount}
            onValueChange={({ value }) => (amount.value = value)}
          />
        </RequiredField>
        <Field.Root>
          <Field.Label>支払方法</Field.Label>
          <RadioGroup
            items={methods}
            value={method}
            orientation="horizontal"
            onChange={(event) => (method.value = (event.target as HTMLInputElement).value)}
          />
        </Field.Root>
        <Field.Root>
          <Field.Label optional>社内メモ</Field.Label>
          <Field.Textarea
            value={memo}
            onInput={(event) => (memo.value = (event.target as HTMLTextAreaElement).value)}
          />
        </Field.Root>
        <Switch
          checked={mail}
          onChange={(event) => (mail.value = (event.target as HTMLInputElement).checked)}
        >
          取引先にメールで送付
        </Switch>
      </div>
      <Dialog.Footer>
        <Dialog.CloseTrigger asChild>
          <Button emphasis="outline" disabled={saving}>
            キャンセル
          </Button>
        </Dialog.CloseTrigger>
        <Button type="submit" loading={saving}>
          保存
        </Button>
      </Dialog.Footer>
    </form>
  );
}
