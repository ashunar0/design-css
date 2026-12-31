// サーバーで描いてから、ブラウザで描き直すアイランドの見本。Hono 版だけで使う。状態は signal で持つ
/* oxlint-disable react/immutability -- Hono の signal は、value に代入して変える */
import { signal } from "hono/jsx/signal";
import { Button } from "#ui/button";
import { Dialog } from "#ui/dialog";
import { Field } from "#ui/field";

export function Editor() {
  const open = signal(false);
  const title = signal("議事録");
  const error = signal(null);
  const saved = signal("");
  const submit = (event) => {
    event.preventDefault();
    error.value = title.value ? null : "題名を入力してください";
    if (error.value) return;
    saved.value = title.value;
    open.value = false;
  };
  return (
    <div>
      <Button onClick={() => (open.value = true)}>編集</Button>
      <Dialog.Root open={open.value} onOpenChange={(details) => (open.value = details.open)}>
        <Dialog.Content>
          <Dialog.Title>題名の編集</Dialog.Title>
          <form onSubmit={submit}>
            <Field.Root invalid={error.value !== null}>
              <Field.Label>題名</Field.Label>
              <Field.Input
                value={title.value}
                onInput={(event) => (title.value = event.currentTarget.value)}
              />
              <Field.ErrorText>{error.value}</Field.ErrorText>
            </Field.Root>
            <Button type="submit">保存</Button>
          </form>
        </Dialog.Content>
      </Dialog.Root>
      <output>{saved.value}</output>
    </div>
  );
}

export const Guide = () => (
  <Dialog.Root>
    <Dialog.Trigger asChild>
      <Button>説明を表示</Button>
    </Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Title>説明</Dialog.Title>
    </Dialog.Content>
  </Dialog.Root>
);
