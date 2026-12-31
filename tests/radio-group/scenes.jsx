// RadioGroup の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { RadioGroup } from "#ui/radio-group";
import { Form, readOnly } from "../field/form";

export const plans = [
  { label: "無料", value: "free" },
  { label: "月払い", value: "monthly" },
  { label: "年払い", value: "yearly" },
];
const Plans = (props) => <RadioGroup items={plans} {...props} />;

export const Basic = () => <Plans label="プラン" name="plan" defaultValue="free" />;

/** name を省略したグループを 2 つ置く */
export const Unnamed = () => (
  <div>
    <Plans label="1 つ目" />
    <Plans label="2 つ目" />
  </div>
);

export function Controlled() {
  const [plan, setPlan] = useState("yearly");
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <Plans label="使う側が持つ" value={plan} onChange={(event) => setPlan(event.target.value)} />
      <button type="button" onClick={() => setPlan(null)}>
        選択を解除
      </button>
      <Plans label="断る" value="yearly" onChange={() => setCalls((count) => count + 1)} />
      <output>{`${plan} ${calls}`}</output>
    </div>
  );
}

export const Locked = () => <Plans label="固定" defaultValue="monthly" {...readOnly(true)} />;

export function Required() {
  const [plan, setPlan] = useState("free");
  return (
    <Form>
      <Plans label="必須" name="required" required />
      <Plans label="任せる" name="own" defaultValue="free" />
      <Plans
        label="使う側が持つ"
        name="plan"
        value={plan}
        onChange={(event) => setPlan(event.target.value)}
      />
    </Form>
  );
}
