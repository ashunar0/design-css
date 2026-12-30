import { useState, type FormEvent, type ReactElement } from "react";
import { Button, Dialog, Field } from "@design-css/react";
import { focusFirstInvalid } from "@design-css/react/functions";
import type { Office, OfficeValues } from "./office";

type Errors = Partial<Record<keyof OfficeValues, string>>;

type Props = {
  title: string;
  /** 編集する拠点。追加のときは渡さない */
  office?: Office;
  onSave: (values: OfficeValues) => void;
  /** 開くボタン */
  children: ReactElement;
};

export function EditDialog({ title, office, onSave, children }: Props) {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const values = readValues(form);
    const errors = validate(values);
    setErrors(errors);
    if (Object.keys(errors).length > 0) {
      // エラーの表示を待ってから移す
      requestAnimationFrame(() => focusFirstInvalid(form));
      return;
    }
    setSaving(true);
    await sendToServer();
    setSaving(false);
    onSave(values);
    setOpen(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={({ open }) => {
        if (saving) return;
        if (open) setErrors({});
        setOpen(open);
      }}
      unmountOnExit
    >
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>{title}</Dialog.Title>
        <form noValidate onSubmit={submit}>
          <Dialog.Body className="flex flex-col gap-5">
            <Field.Root required invalid={Boolean(errors.name)}>
              <Field.Label>
                拠点名
                <Field.RequiredIndicator />
              </Field.Label>
              <Field.Input name="name" defaultValue={office?.name} autoComplete="off" />
              <Field.ErrorText>{errors.name}</Field.ErrorText>
            </Field.Root>
            <Field.Root required invalid={Boolean(errors.address)}>
              <Field.Label>
                所在地
                <Field.RequiredIndicator />
              </Field.Label>
              <Field.Input name="address" defaultValue={office?.address} autoComplete="off" />
              <Field.ErrorText>{errors.address}</Field.ErrorText>
            </Field.Root>
            <Field.Root>
              <Field.Label optional>電話番号</Field.Label>
              <Field.Input
                name="phone"
                type="tel"
                defaultValue={office?.phone}
                placeholder="03-0000-0000"
                autoComplete="off"
              />
            </Field.Root>
          </Dialog.Body>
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
      </Dialog.Content>
    </Dialog.Root>
  );
}

function readValues(form: HTMLFormElement): OfficeValues {
  const data = new FormData(form);
  const read = (name: keyof OfficeValues) => String(data.get(name) ?? "").trim();
  return { name: read("name"), address: read("address"), phone: read("phone") };
}

function validate(values: OfficeValues): Errors {
  const errors: Errors = {};
  if (!values.name) errors.name = "拠点名を入力してください。";
  if (!values.address) errors.address = "所在地を入力してください。";
  return errors;
}

/** サーバーへの保存の代わり。処理中の表示を見せるために待つ */
const sendToServer = () => new Promise((resolve) => setTimeout(resolve, 1000));
