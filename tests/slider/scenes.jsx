// Slider の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Field } from "#ui/field";
import { Slider } from "#ui/slider";
import { Form, readOnly } from "../field/form";

export const States = () => (
  <div>
    <Slider
      label="価格帯"
      showValue
      max={1000}
      step={100}
      defaultValue={[200, 800]}
      formatOptions={{ style: "currency", currency: "JPY" }}
      marks={[0, { value: 1000, label: "上限" }]}
    />
    <Slider aria-label="音量" />
    <Slider aria-label="明るさ" defaultValue={[20, 80]} />
    <Slider aria-label="無効" name="off" disabled invalid defaultValue={[40]} />
    <Slider aria-label="読み取り専用" {...readOnly(true)} defaultValue={[40]} />
  </div>
);

/** 使う側が値を持つ */
export function Controlled({ initial = [20, 80] }) {
  const [value, setValue] = useState(initial);
  const [ends, setEnds] = useState([]);
  return (
    <div style={{ width: "416px" }}>
      <Slider
        label="範囲"
        value={value}
        onValueChange={(details) => setValue(details.value)}
        onValueChangeEnd={(details) => setEnds((all) => [...all, details.value.join("-")])}
      />
      <p data-testid="value">{value.join("-")}</p>
      <p data-testid="ends">{ends.join(" ")}</p>
    </div>
  );
}

/** 値を変えない */
export const Refused = () => <Slider aria-label="音量" value={[50]} onValueChange={() => {}} />;

export const InForm = () => (
  <Form>
    <Field.Root required>
      <Field.Label>予算</Field.Label>
      <Slider name="budget" defaultValue={[20, 80]} step={10} />
      <Field.HelperText>補足</Field.HelperText>
    </Field.Root>
    <Slider aria-label="音量" name="volume" defaultValue={[40]} />
  </Form>
);
