import type { Child } from "hono/jsx";
import { computed, signal } from "hono/jsx/signal";
import { focusFirstInvalid } from "@design-css/hono/functions";
import { Button, Dialog, Field } from "@design-css/hono";
import type { Office, OfficeValues } from "./office";

type Errors = Partial<Record<keyof OfficeValues, string>>;

type Props = {
  title: string;
  /** 編集する拠点。追加のときは渡さない */
  office?: Office;
  onSave: (values: OfficeValues) => void;
  /** 開くボタン */
  children: Child;
};

export function EditDialog({ title, office, onSave, children }: Props) {
  const open = signal(false);
  const errors = signal<Errors>({});
  const saving = signal(false);

  const submit = async (event: Event) => {
    event.preventDefault();
    if (saving.value) return;
    const form = event.currentTarget as HTMLFormElement;
    const values = readValues(form);
    errors.value = validate(values);
    if (Object.keys(errors.value).length > 0) return focusFirstInvalid(form);
    saving.value = true;
    await sendToServer();
    saving.value = false;
    onSave(values);
    open.value = false;
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        if (saving.value) return;
        if (details.open) errors.value = {};
        open.value = details.open;
      }}
      unmountOnExit
    >
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>{title}</Dialog.Title>
        <form novalidate onSubmit={submit}>
          <Dialog.Body class="flex flex-col gap-5">
            <Field.Root required invalid={computed(() => Boolean(errors.value.name))}>
              <Field.Label>
                拠点名
                <Field.RequiredIndicator />
              </Field.Label>
              <Field.Input name="name" defaultValue={office?.name} autocomplete="off" />
              <Field.ErrorText>{computed(() => errors.value.name)}</Field.ErrorText>
            </Field.Root>
            <Field.Root required invalid={computed(() => Boolean(errors.value.address))}>
              <Field.Label>
                所在地
                <Field.RequiredIndicator />
              </Field.Label>
              <Field.Input name="address" defaultValue={office?.address} autocomplete="off" />
              <Field.ErrorText>{computed(() => errors.value.address)}</Field.ErrorText>
            </Field.Root>
            <Field.Root>
              <Field.Label optional>電話番号</Field.Label>
              <Field.Input
                name="phone"
                type="tel"
                defaultValue={office?.phone}
                placeholder="03-0000-0000"
                autocomplete="off"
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
