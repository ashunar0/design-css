// Field の値を読む入力欄の見本
import { Checkbox, Field, NumberInput, PasswordInput, RadioGroup, Select, Switch } from "ui";
import { readOnly, useDirect, useState } from "lib";

const controls = {
  Input: () => <Field.Input />,
  Textarea: () => <Field.Textarea />,
  PasswordInput: () => <PasswordInput />,
  NumberInput: () => <NumberInput unit="円" />,
  Checkbox: () => <Checkbox description="説明">同意する</Checkbox>,
  Switch: () => <Switch description="説明">受け取る</Switch>,
  CheckboxGroup: () => (
    <Checkbox.Group>
      <Checkbox>東京</Checkbox>
    </Checkbox.Group>
  ),
  RadioGroup: () => <RadioGroup items={[{ label: "月払い", value: "month" }]} />,
  Select: () => <Select items={["りんご", "みかん"]} />,
};

const All = (props) =>
  Object.entries(controls).map(([name, Control]) => (
    <Field.Root key={name} id={name} {...props}>
      <Field.Label optional>
        {name}
        <Field.RequiredIndicator />
      </Field.Label>
      <Control />
      <Field.HelperText>補足</Field.HelperText>
      <Field.ErrorText>エラー</Field.ErrorText>
    </Field.Root>
  ));

const changing = (useValue) =>
  function Changing() {
    const [disabled, setDisabled] = useValue(false);
    const [invalid, setInvalid] = useValue(false);
    const [required, setRequired] = useValue(false);
    const [fixed, setFixed] = useValue(false);
    const [helper, setHelper] = useState(true);
    const buttons = {
      無効: setDisabled,
      エラー: setInvalid,
      必須: setRequired,
      読み取り専用: setFixed,
    };
    return (
      <main>
        {Object.entries(buttons).map(([name, set]) => (
          <span key={name}>
            <button onClick={() => set(true)}>{name}にする</button>
            <button onClick={() => set(false)}>{name}をやめる</button>
          </span>
        ))}
        {All({ disabled, invalid, required, ...readOnly(fixed) })}
        <Field.Root id="parts">
          <Field.Label>増減</Field.Label>
          <Field.Input />
          {helper && <Field.HelperText>消える補足</Field.HelperText>}
        </Field.Root>
        <button onClick={() => setHelper(!helper)}>補足を切り替え</button>
      </main>
    );
  };

export const markup = {
  Plain: () => <div>{All({})}</div>,
  Invalid: () => <div>{All({ invalid: true, required: true })}</div>,
  Fixed: () => <div>{All({ disabled: true, ...readOnly(true) })}</div>,
};
export const scenes = {
  /** 値を渡す */
  Values: changing(useState),
  /** Hono では、signal をそのまま渡す */
  Direct: changing(useDirect),
};
