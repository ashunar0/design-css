// RadioGroup の見本
import { Button, Field, RadioGroup } from "ui";
import { classes, readOnly, useSignal, useState } from "lib";

const methods = [
  { value: "transfer", label: "銀行振込" },
  { value: "card", label: "クレジットカード", description: "手数料がかかります" },
  { value: "invoice", label: "請求書払い" },
  { value: "cash", label: "現金", disabled: true },
];

function Display() {
  return (
    <div>
      <RadioGroup name="short" label="短い書き方" items={methods} defaultValue="card" />
      <RadioGroup
        name="horizontal"
        aria-label="横並び"
        orientation="horizontal"
        items={methods}
        value={null}
        onChange={() => {}}
        {...classes("group")}
      />
      <RadioGroup name="disabled" label="無効" items={methods} disabled required />
      <RadioGroup.Root name="composed" value="a" onChange={() => {}} aria-describedby="note">
        <RadioGroup.Label id="own-label">組み立てる書き方</RadioGroup.Label>
        <RadioGroup.Item value="a">
          <RadioGroup.ItemControl />
          <RadioGroup.ItemText id="own-text">項目 A</RadioGroup.ItemText>
          <RadioGroup.ItemDescription id="own-description">A の補足文</RadioGroup.ItemDescription>
        </RadioGroup.Item>
        <RadioGroup.Item value="b" disabled>
          <RadioGroup.ItemControl aria-label="項目 B" />
        </RadioGroup.Item>
      </RadioGroup.Root>
      <Field.Root required invalid {...readOnly(true)}>
        <Field.Label>支払い方法</Field.Label>
        <RadioGroup name="field" items={methods} />
        <Field.HelperText>次回の請求から反映されます</Field.HelperText>
        <Field.ErrorText>支払い方法を選択してください</Field.ErrorText>
      </Field.Root>
      <RadioGroup label="name を省略" items={methods.slice(0, 2)} />
    </div>
  );
}

const plans = [
  { value: "monthly", label: "月払い" },
  { value: "yearly", label: "年払い" },
  { value: "free", label: "無料" },
];

function Form() {
  const [plan, setPlan] = useSignal("monthly");
  const [calls, setCalls] = useState(0);
  const [locked, setLocked] = useState(true);
  const [sent, setSent] = useState("");
  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(new URLSearchParams(new FormData(event.currentTarget)).toString());
        }}
      >
        <RadioGroup name="own" label="任せる" items={plans} defaultValue="yearly" />
        <RadioGroup
          name="plan"
          label="親の signal"
          items={plans}
          value={plan}
          onChange={(event) => setPlan(event.target.value)}
        />
        <RadioGroup
          name="refused"
          label="断る"
          items={plans}
          value="yearly"
          onChange={() => setCalls((count) => count + 1)}
        />
        <RadioGroup
          name="empty"
          label="未選択のまま断る"
          items={plans}
          value={null}
          onChange={() => {}}
        />
        <RadioGroup
          name="locked"
          label="読み取り専用"
          items={plans}
          defaultValue="monthly"
          {...readOnly(locked)}
        />
        <RadioGroup name="required" label="必須" items={plans} required />
        <Button onClick={() => setLocked(false)}>変更できるようにする</Button>
        <Button onClick={() => setPlan(null)}>選択を解除</Button>
        <Button type="submit">送信</Button>
        <Button type="reset">リセット</Button>
      </form>
      <span data-testid="plan">{String(plan)}</span>
      <span data-testid="calls">{calls}</span>
      <span data-testid="sent">{sent}</span>
    </div>
  );
}

export const markup = { Display, Form };
export const scenes = {};
