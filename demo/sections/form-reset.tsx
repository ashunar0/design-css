import { memo, useActionState, useState } from "react";
import {
  Button,
  Checkbox,
  Combobox,
  createListCollection,
  DatePicker,
  Field,
  Input,
  NumberInput,
  RadioGroup,
  Select,
  Switch,
  useComboboxCollection,
} from "@design-css/react";
import { Item } from "../item";

const plans = [
  { label: "月額", value: "monthly" },
  { label: "年額", value: "yearly" },
];

const planCollection = createListCollection({ items: plans });

function PlanSelect({
  label,
  ...props
}: Omit<Parameters<typeof Select.Root>[0], "collection"> & { label: string }) {
  return (
    <Select.Root {...props} collection={planCollection}>
      <Select.Control>
        <Select.Trigger aria-label={label}>
          <Select.ValueText placeholder="未選択" />
          <Select.Indicator />
        </Select.Trigger>
      </Select.Control>
      <Select.Content>
        {plans.map((item) => (
          <Select.Item key={item.value} item={item}>
            <Select.ItemText>{item.label}</Select.ItemText>
            <Select.ItemIndicator />
          </Select.Item>
        ))}
      </Select.Content>
      <Select.HiddenSelect />
    </Select.Root>
  );
}

/** 送信が終わっても描画し直されない部分 */
const Memoized = memo(function Memoized() {
  return <NumberInput aria-label="描画し直されない金額" name="memoized" defaultValue="1000" />;
});

/** 使う側が値を持つ場合。<form action> がエラーを返すと、React がフォームをリセットする */
function ControlledForm() {
  const [agreed, setAgreed] = useState(false);
  const [notify, setNotify] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, action] = useActionState(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return "保存できませんでした。";
  }, "");
  return (
    <form action={action} style={{ display: "grid", gap: "1rem" }}>
      <Checkbox.Root>
        <Checkbox.Control checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
        <Checkbox.Label>リセット後も同意</Checkbox.Label>
      </Checkbox.Root>
      <Switch.Root>
        <Switch.Control checked={notify} onChange={(event) => setNotify(event.target.checked)} />
        <Switch.Label>リセット後も通知</Switch.Label>
      </Switch.Root>
      <RadioGroup.Root
        aria-label="リセット後の支払い"
        value={plan}
        onChange={(event) => setPlan(event.target.value)}
      >
        {plans.map(({ label, value }) => (
          <RadioGroup.Item key={value} value={value}>
            <RadioGroup.ItemControl />
            <RadioGroup.ItemText>{label}の支払い</RadioGroup.ItemText>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <NumberInput aria-label="送信後の金額" name="amount" defaultValue="1000" />
      <Memoized />
      <PlanSelect
        label="送信後のプラン"
        name="selected"
        value={selected}
        // 未選択に戻す操作は受け取らない
        onValueChange={({ value }) => value.length > 0 && setSelected(value)}
      />
      <PlanSelect label="送信後のプラン（値を任せる）" name="own" defaultValue={["monthly"]} />
      <div className="row">
        <Button type="submit">失敗する保存</Button>
        <Button
          emphasis="outline"
          type="reset"
          // リセットボタンで値も戻すときは、使う側で戻す
          onClick={() => {
            setAgreed(false);
            setNotify(false);
          }}
        >
          値を戻す
        </Button>
      </div>
      <output data-testid="controlled-error">{error}</output>
    </form>
  );
}

/** 部品に値を任せる場合。最初の値に戻る */
function UncontrolledForm() {
  const candidates = useComboboxCollection({ items: plans });
  return (
    <form style={{ display: "grid", gap: "1rem" }} data-testid="uncontrolled">
      <Field.Root>
        <Field.Label>戻る金額</Field.Label>
        <NumberInput name="amount" defaultValue="1000" />
      </Field.Root>
      <Field.Root>
        <Field.Label>戻る日付</Field.Label>
        <DatePicker.Root name="date" defaultValue={["2026-12-28"]}>
          <DatePicker.Control>
            <DatePicker.Input />
            <DatePicker.Trigger />
          </DatePicker.Control>
          <DatePicker.Content />
        </DatePicker.Root>
      </Field.Root>
      <Field.Root>
        <Field.Label>戻るプラン</Field.Label>
        <Combobox.Root {...candidates} name="plan" defaultValue={["monthly"]}>
          <Combobox.Control>
            <Combobox.Input />
            <Combobox.Trigger />
          </Combobox.Control>
          <Combobox.Content>
            {candidates.collection.items.map((item) => (
              <Combobox.Item key={item.value} item={item}>
                <Combobox.ItemText>{item.label}</Combobox.ItemText>
                <Combobox.ItemIndicator />
              </Combobox.Item>
            ))}
          </Combobox.Content>
        </Combobox.Root>
      </Field.Root>
      <Input name="note" aria-label="戻る備考" defaultValue="初期値" />
      <Button type="reset" emphasis="outline" style={{ justifySelf: "start" }}>
        最初の値に戻す
      </Button>
    </form>
  );
}

export function FormResetSection() {
  return (
    <section id="form-reset">
      <h2>フォームのリセット</h2>
      <Item title="使う側が値を持つ場合">
        <ControlledForm />
      </Item>
      <Item title="部品に値を任せる場合">
        <UncontrolledForm />
      </Item>
    </section>
  );
}
