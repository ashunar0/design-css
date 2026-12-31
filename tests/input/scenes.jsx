// Input と Textarea の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Field } from "#ui/field";
import { Input } from "#ui/input";
import { PasswordInput } from "#ui/password-input";
import { Textarea } from "#ui/textarea";

/** useTextValue を使う入力欄 */
export const controls = {
  Input: (props) => <Input aria-label="Input" {...props} />,
  Textarea: (props) => <Textarea aria-label="Textarea" {...props} />,
  PasswordInput: (props) => <PasswordInput aria-label="PasswordInput" {...props} />,
  "Field.Input": (props) => (
    <Field.Root>
      <Field.Input aria-label="Field.Input" {...props} />
    </Field.Root>
  ),
  "Field.Textarea": (props) => (
    <Field.Root>
      <Field.Textarea aria-label="Field.Textarea" {...props} />
    </Field.Root>
  ),
};

/** 最初の値だけを渡す欄と、使う側が値を持つ欄 */
export const Basic = ({ render }) => {
  const [own, setOwn] = useState("");
  const [text, setText] = useState("abc");
  return (
    <div>
      {render({
        "aria-label": "任せる",
        defaultValue: "abc",
        onChange: (event) => setOwn(event.currentTarget.value),
      })}
      {render({
        "aria-label": "使う側が持つ",
        value: text,
        onChange: (event) => setText(event.currentTarget.value),
      })}
      <output>{`${own} ${text}`}</output>
    </div>
  );
};

/** 5 文字まで受け取り、それより長い変更は断る */
export function Limited({ render }) {
  const [text, setText] = useState("abcd");
  const [last, setLast] = useState("");
  return (
    <div>
      {render({
        value: text,
        onChange: (event) => {
          const { value } = event.currentTarget;
          setLast(value);
          if (value.length <= 5) setText(value);
        },
      })}
      <output>{last}</output>
    </div>
  );
}

/** 数値で持つ */
export function Amount() {
  const [amount, setAmount] = useState(1);
  return (
    <div>
      <Input
        type="number"
        step="any"
        aria-label="金額"
        value={amount}
        onChange={(event) => setAmount(Number(event.currentTarget.value))}
      />
      <output>{amount}</output>
    </div>
  );
}

/** onInput と onChange の両方で受け取り、変更は断る */
export function BothHandlers() {
  const [log, setLog] = useState("");
  const add = (name) => (event) => {
    const { value } = event.currentTarget;
    setLog((log) => `${log}${name}:${value} `);
  };
  return (
    <div>
      <Input aria-label="両方" value="abc" onInput={add("input")} onChange={add("change")} />
      <output>{log}</output>
    </div>
  );
}
