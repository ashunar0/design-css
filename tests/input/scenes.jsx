// Input と Textarea の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Field } from "#ui/field";
import { Input } from "#ui/input";
import { PasswordInput } from "#ui/password-input";
import { Textarea } from "#ui/textarea";
import { Form } from "../field/form";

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

/** サーバーの HTML で、タグの文字や先頭の改行を含む値 */
export const texts = {
  タグの文字: 'a < b & c > d "e" </textarea><b>f</b> &lt;',
  先頭の改行: "\n\n3 行目",
};
export const Texts = () => (
  <div>
    {Object.entries(texts).map(([name, text]) => (
      <div key={name}>
        <Textarea aria-label={`${name} defaultValue`} defaultValue={text} />
        <Textarea aria-label={`${name} value`} value={text} onChange={() => {}} />
        <Field.Root>
          <Field.Textarea aria-label={`${name} Field`} defaultValue={text} />
        </Field.Root>
      </div>
    ))}
    <Textarea aria-label="値なし" />
  </div>
);

/** 最初の値を渡す欄と、使う側が値を持つ欄を、フォームに置く。ボタンでも値を変える */
export function TextareaForm() {
  const [text, setText] = useState("使う側");
  return (
    <Form onReset={() => setText("使う側")}>
      <Textarea aria-label="任せる" name="own" defaultValue="最初" />
      <Field.Root>
        <Field.Textarea aria-label="Field で任せる" name="field" defaultValue="最初" />
      </Field.Root>
      <Textarea
        aria-label="使う側が持つ"
        name="text"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <button type="button" onClick={() => setText("置き換え")}>
        置き換え
      </button>
    </Form>
  );
}

const lines = {
  Input: (props) => <Input {...props} />,
  "Input（アイコン）": (props) => <Input icon={<svg />} {...props} />,
  "Field.Input": (props) => (
    <Field.Root>
      <Field.Input {...props} />
    </Field.Root>
  ),
  PasswordInput: (props) => <PasswordInput {...props} />,
};
/** 下線だけの入力欄。states は、名前と props */
export const Lines = ({ states = { 標準: {} } }) => (
  <div>
    {Object.entries(lines).flatMap(([name, render]) =>
      Object.entries(states).map(([state, props]) => (
        <div key={`${name} ${state}`}>
          {render({ "aria-label": `${name} ${state}`, flushed: true, ...props })}
        </div>
      )),
    )}
  </div>
);
/** サーバーの HTML の比較に使う */
export const Flushed = () => <Lines />;
