import { useState, type FormEvent, type RefObject } from "react";
import {
  Button,
  Combobox,
  DatePicker,
  Dialog,
  Field,
  NumberInput,
  RadioGroup,
  Switch,
} from "@design-css/react";
import { focusFirstInvalid } from "@design-css/react/functions";
import { clients, methods, type Invoice } from "./data";

type Errors = Partial<Record<"client" | "issued" | "due" | "amount", string>>;

function validate(invoice: Invoice, amount: string): Errors {
  const errors: Errors = {};
  if (!invoice.client) errors.client = "取引先を選択してください。";
  if (!invoice.issued) errors.issued = "請求日を入力してください。";
  if (!invoice.due) errors.due = "支払期限を入力してください。";
  else if (invoice.issued && invoice.due < invoice.issued)
    errors.due = "請求日以降の日付を入力してください。";
  if (!/^[1-9]\d*$/.test(amount)) errors.amount = "1 以上の整数を入力してください。";
  return errors;
}

function DateField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <DatePicker.Root
      value={value ? [value] : []}
      onValueChange={(details) => onChange(details.value[0] ?? "")}
    >
      <DatePicker.Control>
        <DatePicker.Input />
        <DatePicker.Trigger />
      </DatePicker.Control>
      <DatePicker.Content />
    </DatePicker.Root>
  );
}

function EditForm({
  invoice,
  onSave,
}: {
  invoice: Invoice;
  onSave: (invoice: Invoice) => Promise<void>;
}) {
  const [draft, setDraft] = useState(invoice);
  const [amount, setAmount] = useState(String(invoice.amount));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const change = (values: Partial<Invoice>) => setDraft((current) => ({ ...current, ...values }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const next = validate(draft, amount);
    setErrors(next);
    if (Object.keys(next).length > 0) return focusFirstInvalid(event.currentTarget);
    setSaving(true);
    await onSave({ ...draft, amount: Number(amount) });
  };

  return (
    <form noValidate onSubmit={submit}>
      <div className="edit-fields">
        <Field.Root required invalid={!!errors.client}>
          <Field.Label>
            取引先
            <Field.RequiredIndicator />
          </Field.Label>
          <Combobox
            items={clients}
            keywords={(client) => client.kana}
            value={draft.client || null}
            onValueChange={({ value }) => change({ client: value ?? "" })}
            placeholder="取引先を検索"
          />
          <Field.ErrorText>{errors.client}</Field.ErrorText>
        </Field.Root>
        <div className="edit-dates">
          <Field.Root required invalid={!!errors.issued}>
            <Field.Label>
              請求日
              <Field.RequiredIndicator />
            </Field.Label>
            <DateField value={draft.issued} onChange={(issued) => change({ issued })} />
            <Field.ErrorText>{errors.issued}</Field.ErrorText>
          </Field.Root>
          <Field.Root required invalid={!!errors.due}>
            <Field.Label>
              支払期限
              <Field.RequiredIndicator />
            </Field.Label>
            <DateField value={draft.due} onChange={(due) => change({ due })} />
            <Field.ErrorText>{errors.due}</Field.ErrorText>
          </Field.Root>
        </div>
        <Field.Root required invalid={!!errors.amount}>
          <Field.Label>
            金額
            <Field.RequiredIndicator />
          </Field.Label>
          <NumberInput
            unit="円"
            min={1}
            value={amount}
            onValueChange={({ value }) => setAmount(value)}
          />
          <Field.ErrorText>{errors.amount}</Field.ErrorText>
        </Field.Root>
        <Field.Root>
          <Field.Label>支払方法</Field.Label>
          <RadioGroup.Root
            value={draft.method}
            orientation="horizontal"
            onChange={(event) => change({ method: event.target.value })}
          >
            {methods.map((method) => (
              <RadioGroup.Item key={method.value} value={method.value}>
                <RadioGroup.ItemControl />
                <RadioGroup.ItemText>{method.label}</RadioGroup.ItemText>
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
        </Field.Root>
        <Field.Root>
          <Field.Label optional>明細のメモ</Field.Label>
          <Field.Textarea
            value={draft.memo}
            onChange={(event) => change({ memo: event.target.value })}
          />
          <Field.HelperText>請求書には記載されません。</Field.HelperText>
        </Field.Root>
        <Switch.Root>
          <Switch.Control
            checked={draft.mail}
            onChange={(event) => change({ mail: event.target.checked })}
          />
          <Switch.Label>取引先にメールで送付</Switch.Label>
        </Switch.Root>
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

export function EditDialog({
  invoice,
  returnFocusTo,
  onClose,
  onSave,
}: {
  invoice: Invoice | null;
  returnFocusTo: RefObject<HTMLElement | null>;
  onClose: () => void;
  onSave: (invoice: Invoice) => Promise<void>;
}) {
  return (
    <Dialog.Root
      open={invoice !== null}
      onOpenChange={onClose}
      closedby="closerequest"
      returnFocusTo={returnFocusTo}
    >
      <Dialog.Content>
        <Dialog.CloseButton />
        <Dialog.Title>請求書を編集</Dialog.Title>
        <Dialog.Description>{invoice?.id}</Dialog.Description>
        {invoice && <EditForm key={invoice.id} invoice={invoice} onSave={onSave} />}
      </Dialog.Content>
    </Dialog.Root>
  );
}
