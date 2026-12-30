import { Field, RadioGroup } from "@design-css/react";
import { Item } from "../item";

type Option = { value: string; label: string; description?: string; disabled?: boolean };
const methods: Option[] = [
  { value: "transfer", label: "銀行振込" },
  { value: "card", label: "クレジットカード" },
  { value: "invoice", label: "請求書払い" },
];
const plans: Option[] = [
  { value: "monthly", label: "月払い", description: "毎月 1 日に請求します。" },
  {
    value: "yearly",
    label:
      "年払い。契約の開始日から 1 年分をまとめて請求し、途中で解約した場合は残りの月数に応じて返金する",
    description:
      "月払いより 2 か月分お得です。支払い方法は、銀行振込とクレジットカードから選択できます。領収書は支払いの確認後に発行します。",
  },
  {
    value: "trial",
    label: "無料トライアル",
    description: "利用期間が終了しています。",
    disabled: true,
  },
];

export function DemoRadioGroup({
  options = methods,
  label,
  ...props
}: Omit<Parameters<typeof RadioGroup.Root>[0], "children"> & {
  options?: Option[];
  label?: string;
}) {
  return (
    <RadioGroup.Root {...props}>
      {label && <RadioGroup.Label>{label}</RadioGroup.Label>}
      {options.map(({ value, label, description, disabled }) => (
        <RadioGroup.Item key={value} value={value} disabled={disabled}>
          <RadioGroup.ItemControl />
          <RadioGroup.ItemText>{label}</RadioGroup.ItemText>
          {description && <RadioGroup.ItemDescription>{description}</RadioGroup.ItemDescription>}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

export function RadioGroupSection() {
  return (
    <section id="radio-group">
      <h2>RadioGroup</h2>
      <Item title="標準">
        <div className="fields">
          <DemoRadioGroup label="支払い方法" defaultValue="transfer" />
          <DemoRadioGroup label="支払い方法（未選択）" />
        </div>
      </Item>
      <Item title="横並び">
        <DemoRadioGroup label="支払い方法（横並び）" orientation="horizontal" defaultValue="card" />
      </Item>
      <Item title="状態">
        <div className="fields">
          <DemoRadioGroup label="disabled" defaultValue="transfer" disabled />
          <DemoRadioGroup label="readOnly" defaultValue="transfer" readOnly />
          <DemoRadioGroup label="invalid" defaultValue="transfer" invalid />
        </div>
      </Item>
      <Item title="ItemDescription">
        <DemoRadioGroup label="請求の間隔" options={plans} defaultValue="monthly" />
      </Item>
      <Item title="Field">
        <div className="fields">
          <Field.Root required>
            <Field.Label>
              受取方法
              <Field.RequiredIndicator />
            </Field.Label>
            <DemoRadioGroup defaultValue="card" />
            <Field.HelperText>次回の請求から反映されます。</Field.HelperText>
          </Field.Root>
          <Field.Root required invalid>
            <Field.Label>
              支払い方法
              <Field.RequiredIndicator />
            </Field.Label>
            <DemoRadioGroup />
            <Field.ErrorText>支払い方法を選択してください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
    </section>
  );
}
