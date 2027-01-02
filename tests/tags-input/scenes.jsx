// TagsInput の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Field } from "#ui/field";
import { TagsInput } from "#ui/tags-input";
import { Form, readOnly } from "../field/form";

export const States = () => (
  <div>
    <TagsInput name="tag" defaultValue={["請求書", "経費"]} placeholder="例" aria-label="標準" />
    <TagsInput required placeholder="例: 請求書" aria-label="未入力" />
    <TagsInput name="off" disabled invalid size="sm" defaultValue={["a"]} aria-label="無効" />
    <TagsInput {...readOnly(true)} defaultValue={["a"]} aria-label="読み取り専用" />
  </div>
);

/** 使う側が値を持つ */
export function Controlled() {
  const [value, setValue] = useState(["経費"]);
  return (
    <div>
      <TagsInput
        aria-label="キーワード"
        value={value}
        onValueChange={(details) => setValue(details.value)}
      />
      <p data-testid="value">{value.join("|")}</p>
      <button type="button">次</button>
    </div>
  );
}

export const InForm = () => (
  <Form>
    <Field.Root required>
      <Field.Label>キーワード</Field.Label>
      <TagsInput name="tag" max={2} defaultValue={["経費"]} />
      <Field.HelperText>補足</Field.HelperText>
    </Field.Root>
  </Form>
);
