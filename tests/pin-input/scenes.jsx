// PinInput の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Field } from "#ui/field";
import { PinInput } from "#ui/pin-input";
import { Form, readOnly } from "../field/form";

export const States = () => (
  <div>
    <PinInput name="code" defaultValue="123" aria-label="標準" />
    <PinInput type="alphanumeric" length={4} mask defaultValue="a1" aria-label="英数字" />
    <PinInput disabled invalid size="sm" length={4} defaultValue="1234" aria-label="無効" />
    <PinInput {...readOnly(true)} length={4} defaultValue="1234" aria-label="読み取り専用" />
  </div>
);

/** 使う側が値を持つ */
export function Controlled() {
  const [value, setValue] = useState("");
  const [completed, setCompleted] = useState([]);
  return (
    <div>
      <button type="button">前</button>
      <PinInput
        aria-label="認証コード"
        length={4}
        value={value}
        onValueChange={(details) => setValue(details.value)}
        onValueComplete={(details) => setCompleted((all) => [...all, details.value])}
      />
      <p data-testid="value">{value}</p>
      <p data-testid="completed">{completed.join(" ")}</p>
      <button type="button" onClick={() => setValue("")}>
        消去
      </button>
    </div>
  );
}

export const InForm = () => (
  <Form>
    <Field.Root required>
      <Field.Label>認証コード</Field.Label>
      <PinInput name="code" length={4} />
      <Field.HelperText>補足</Field.HelperText>
    </Field.Root>
  </Form>
);
