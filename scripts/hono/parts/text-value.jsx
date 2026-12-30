// Input・Textarea・PasswordInput と、Field の入力欄の、使う側が値を持つときの見本
import { Field, Input, PasswordInput, Textarea } from "ui";
import { useDirect, useSignal, useState } from "lib";

const controls = {
  Input: (props) => <Input {...props} aria-label="Input" />,
  Textarea: (props) => <Textarea {...props} aria-label="Textarea" />,
  PasswordInput: (props) => <PasswordInput {...props} aria-label="PasswordInput" />,
  "Field.Input": (props) => (
    <Field.Root>
      <Field.Label>Field.Input</Field.Label>
      <Field.Input {...props} />
    </Field.Root>
  ),
  "Field.Textarea": (props) => (
    <Field.Root>
      <Field.Label>Field.Textarea</Field.Label>
      <Field.Textarea {...props} />
    </Field.Root>
  ),
};

/** 変更を受け取るだけで、値を変えない */
const refuse = (useValue) =>
  function Refuse({ render }) {
    const [text] = useValue("abcd");
    const [calls, setCalls] = useValue("");
    const [last, setLast] = useValue("");
    return (
      <div>
        {render({
          value: text,
          onChange: (event) => {
            setCalls("受け取った変更:");
            setLast(event.currentTarget.value);
          },
        })}
        <output>
          {calls} {last}
        </output>
      </div>
    );
  };
/** 5 文字まで受け取る */
const limit = (useValue) =>
  function Limit({ render }) {
    const [text, setText] = useValue("abcd");
    return (
      <div>
        {render({
          value: text,
          onChange: (event) => {
            if (event.currentTarget.value.length <= 5) setText(event.currentTarget.value);
          },
        })}
        <output>{text}</output>
      </div>
    );
  };
/** 数字だけを残す */
function Digits() {
  const [text, setText] = useState("12");
  return (
    <Input
      aria-label="数字だけ"
      value={text}
      onChange={(event) => setText(event.currentTarget.value.replace(/\D/g, ""))}
    />
  );
}
/** 最初の値だけを渡し、変更も受け取る */
function Own() {
  const [text, setText] = useState("");
  return (
    <div>
      <Input
        aria-label="最初の値"
        defaultValue="abc"
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <PasswordInput
        aria-label="最初のパスワード"
        defaultValue="abc"
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <Input
        aria-label="両方で受け取る"
        value="abc"
        onInput={(event) => setText(event.currentTarget.value)}
        onChange={(event) => {
          const { value } = event.currentTarget;
          setText((text) => `${text} ${value}`);
        }}
      />
      <output>{text}</output>
    </div>
  );
}
/** 数値で持つ */
function Amount() {
  const [amount, setAmount] = useState(1);
  return (
    <Input
      type="number"
      step="any"
      aria-label="数値"
      value={amount}
      onChange={(event) => setAmount(Number(event.currentTarget.value))}
    />
  );
}

const list = (Case) => () => (
  <main>
    {Object.entries(controls).map(([name, render]) => (
      <Case key={name} render={render} />
    ))}
  </main>
);

export const markup = {};
export const scenes = {
  Refused: list(refuse(useState)),
  Limited: list(limit(useSignal)),
  // Hono では、signal をそのまま渡す
  RefusedDirect: list(refuse(useDirect)),
  LimitedDirect: list(limit(useDirect)),
  Others: () => (
    <main>
      <Digits />
      <Amount />
      <Own />
    </main>
  ),
};
