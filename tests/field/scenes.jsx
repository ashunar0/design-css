// Field の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Checkbox } from "#ui/checkbox";
import { Combobox } from "#ui/combobox";
import { DatePicker } from "#ui/date-picker";
import { Field } from "#ui/field";
import { FileUpload } from "#ui/file-upload";
import { NumberInput } from "#ui/number-input";
import { PasswordInput } from "#ui/password-input";
import { PinInput } from "#ui/pin-input";
import { RadioGroup } from "#ui/radio-group";
import { Select } from "#ui/select";
import { Slider } from "#ui/slider";
import { Switch } from "#ui/switch";
import { TagsInput } from "#ui/tags-input";
import { TimeInput } from "#ui/time-input";
import { readOnly } from "./form";

/** Field の中に置く入力欄 */
export const controls = {
  Input: () => <Field.Input />,
  Textarea: () => <Field.Textarea />,
  PasswordInput: () => <PasswordInput />,
  NumberInput: () => <NumberInput unit="円" />,
  TimeInput: () => <TimeInput />,
  PinInput: () => <PinInput />,
  TagsInput: () => <TagsInput />,
  Slider: () => <Slider />,
  SliderRange: () => <Slider defaultValue={[20, 80]} />,
  Checkbox: () => <Checkbox>同意する</Checkbox>,
  Switch: () => <Switch>受け取る</Switch>,
  CheckboxGroup: () => (
    <Checkbox.Group>
      <Checkbox>東京</Checkbox>
    </Checkbox.Group>
  ),
  RadioGroup: () => <RadioGroup items={[{ label: "月払い", value: "month" }]} />,
  Select: () => <Select items={["りんご"]} />,
  Combobox: () => <Combobox items={["りんご"]} />,
  DatePicker: () => (
    <DatePicker.Root>
      <DatePicker.Control>
        <DatePicker.Input />
        <DatePicker.Trigger />
      </DatePicker.Control>
      <DatePicker.Content />
    </DatePicker.Root>
  ),
  FileUpload: () => <FileUpload />,
};

const flags = ["disabled", "invalid", "required", "readOnly"];
/** ボタンを押すと、その状態だけを true にする */
export function Changing({ Control }) {
  const [on, setOn] = useState("");
  const props = Object.fromEntries(flags.slice(0, 3).map((name) => [name, on === name]));
  return (
    <div>
      {[...flags, "none"].map((name) => (
        <button key={name} type="button" data-set={name} onClick={() => setOn(name)}>
          {name}
        </button>
      ))}
      <Field.Root {...props} {...readOnly(on === "readOnly")}>
        <Field.Label>
          欄
          <Field.RequiredIndicator />
        </Field.Label>
        <Control />
        <Field.HelperText>補足</Field.HelperText>
        <Field.ErrorText>エラー</Field.ErrorText>
      </Field.Root>
    </div>
  );
}

export function Helper() {
  const [isShown, setShown] = useState(true);
  return (
    <div>
      <Field.Root>
        <Field.Label>欄</Field.Label>
        <Field.Input />
        {isShown && <Field.HelperText>補足</Field.HelperText>}
      </Field.Root>
      <button type="button" onClick={() => setShown(!isShown)}>
        切り替え
      </button>
    </div>
  );
}

export const Invalid = () => (
  <Field.Root id="mail" invalid>
    <Field.Label>メール</Field.Label>
    <Field.Input aria-describedby="note" />
    <Field.HelperText>補足</Field.HelperText>
    <Field.ErrorText>エラー</Field.ErrorText>
  </Field.Root>
);

/** 送信すると、エラーになる */
export function Submit() {
  const [invalid, setInvalid] = useState(false);
  return (
    <div>
      <Field.Root invalid={invalid}>
        <Field.Label>件名</Field.Label>
        <Field.Input />
        <Field.ErrorText>入力してください</Field.ErrorText>
      </Field.Root>
      <button type="button" onClick={() => setInvalid(true)}>
        送信
      </button>
    </div>
  );
}
