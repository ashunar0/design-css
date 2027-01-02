// TimeInput の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Field } from "#ui/field";
import { TimeInput } from "#ui/time-input";
import { Form, readOnly } from "../field/form";

export const States = () => (
  <div>
    <TimeInput name="start" defaultValue="09:30" aria-label="開始時刻" />
    <TimeInput aria-label="終了時刻" />
    <TimeInput name="off" disabled invalid size="sm" defaultValue="10:00" aria-label="無効" />
    <TimeInput {...readOnly(true)} defaultValue="11:00" aria-label="読み取り専用" />
  </div>
);

/** 使う側が値を持つ */
export function Controlled() {
  const [value, setValue] = useState("09:30");
  return (
    <div>
      <TimeInput
        aria-label="開始時刻"
        value={value}
        onValueChange={(details) => setValue(details.value)}
      />
      <p role="status">{value || "未入力"}</p>
      <button type="button" onClick={() => setValue("13:00")}>
        午後にする
      </button>
    </div>
  );
}

export const InForm = () => (
  <Form>
    <Field.Root required>
      <Field.Label>開始時刻</Field.Label>
      <TimeInput name="start" min="09:00" max="18:00" defaultValue="10:00" />
    </Field.Root>
  </Form>
);
