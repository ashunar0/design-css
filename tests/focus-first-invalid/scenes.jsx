// focusFirstInvalid の見本。React 版と Hono 版の両方で使う
import { useRef, useState } from "#jsx";
import { Checkbox } from "#ui/checkbox";
import { Field } from "#ui/field";
import { Switch } from "#ui/switch";
import { focusFirstInvalid } from "../../packages/core/src/functions/focus-first-invalid";
import { controls } from "../field/scenes";

const inField = [
  "Input",
  "Textarea",
  "Select",
  "Combobox",
  "DatePicker",
  "NumberInput",
  "RadioGroup",
];
export const names = [...inField, "Checkbox", "Switch"];

/** ボタンを押すたびに、上の欄から 1 つずつエラーを消す。消えた直後に呼ぶので、画面には前回のエラーが残っている */
export function Steps() {
  const form = useRef(null);
  const [fixed, setFixed] = useState(-1);
  const isInvalid = (name) => fixed >= 0 && names.indexOf(name) >= fixed;
  return (
    <form ref={form}>
      {inField.map((name) => {
        const Control = controls[name];
        return (
          <Field.Root key={name} id={name} invalid={isInvalid(name)}>
            <Field.Label>{name}</Field.Label>
            <Control />
          </Field.Root>
        );
      })}
      <Checkbox id="Checkbox" invalid={isInvalid("Checkbox")}>
        同意する
      </Checkbox>
      <Switch id="Switch" invalid={isInvalid("Switch")}>
        通知
      </Switch>
      <button
        type="button"
        onClick={() => {
          setFixed(fixed + 1);
          focusFirstInvalid(form.current);
        }}
      >
        申請
      </button>
    </form>
  );
}
