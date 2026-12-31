// Checkbox の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Checkbox } from "#ui/checkbox";
import { Form, readOnly } from "../field/form";

export const Basic = () => (
  <Form>
    <Checkbox name="news" value="weekly">
      お知らせ
    </Checkbox>
  </Form>
);

/** 変更を受け取るだけで、値を変えない */
export function Refused() {
  const [calls, setCalls] = useState(0);
  const refuse = () => setCalls((count) => count + 1);
  return (
    <div>
      <Checkbox checked onChange={refuse}>
        オン
      </Checkbox>
      <Checkbox checked={false} onChange={refuse}>
        オフ
      </Checkbox>
      <output>{calls}</output>
    </div>
  );
}

export function Locked() {
  const [locked, setLocked] = useState(true);
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <Checkbox {...readOnly(locked)} onChange={() => setCalls((count) => count + 1)}>
        固定
      </Checkbox>
      <button type="button" onClick={() => setLocked(false)}>
        変更を許可
      </button>
      <output>{calls}</output>
    </div>
  );
}

const items = ["見積書", "請求書"];
export function SelectAll() {
  const [selected, setSelected] = useState(["請求書"]);
  const all = selected.length === items.length;
  return (
    <div>
      <Checkbox
        checked={all}
        indeterminate={selected.length > 0 && !all}
        onChange={() => setSelected(all ? [] : items)}
      >
        すべて選択
      </Checkbox>
      {items.map((item) => (
        <Checkbox
          key={item}
          checked={selected.includes(item)}
          onChange={() =>
            setSelected(
              selected.includes(item)
                ? selected.filter((other) => other !== item)
                : [...selected, item],
            )
          }
        >
          {item}
        </Checkbox>
      ))}
    </div>
  );
}

/** 一部選択のまま、変更を断る */
export const Mixed = () => (
  <Checkbox checked={false} indeterminate onChange={() => {}}>
    一部選択
  </Checkbox>
);

/** 状態を任せる項目と、使う側が持つ項目 */
export function Both(props) {
  const [agreed, setAgreed] = useState(false);
  return (
    <Form {...props}>
      <Checkbox defaultChecked>任せる</Checkbox>
      <Checkbox checked={agreed} onChange={(event) => setAgreed(event.target.checked)}>
        使う側が持つ
      </Checkbox>
      <output data-testid="agreed">{String(agreed)}</output>
    </Form>
  );
}

/** <form action>。React は、送信が終わるとフォームをリセットする */
export function Action() {
  const [agreed, setAgreed] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <form
      action={async () => {
        await Promise.resolve();
        setCount((count) => count + 1);
      }}
    >
      <Checkbox checked={agreed} onChange={(event) => setAgreed(event.target.checked)}>
        使う側が持つ
      </Checkbox>
      <button type="submit">送信</button>
      <output>{count}</output>
    </form>
  );
}
