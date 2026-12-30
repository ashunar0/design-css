// Checkbox の見本
import { Button, Checkbox, Field } from "ui";
import { classes, readOnly, useSignal, useState } from "lib";

function Display() {
  return (
    <div>
      <Checkbox>短い書き方</Checkbox>
      <Checkbox
        defaultChecked
        name="news"
        value="weekly"
        {...classes("box")}
        style={{ color: "red" }}
      >
        選択中
      </Checkbox>
      <Checkbox description="補足文" invalid required>
        補足文のある項目
      </Checkbox>
      <Checkbox indeterminate disabled>
        一部選択
      </Checkbox>
      <Checkbox aria-label="ラベルなし" {...readOnly(true)} defaultChecked />
      <Checkbox {...readOnly(false)}>読み取り専用ではない</Checkbox>
      <Checkbox.Root>
        <Checkbox.Control aria-describedby="note" checked onChange={() => {}} />
        <Checkbox.Label id="own-label">組み立てる書き方</Checkbox.Label>
        <Checkbox.Description id="own-description">id を指定した補足文</Checkbox.Description>
      </Checkbox.Root>
      <Field.Root required invalid>
        <Field.Label>同意</Field.Label>
        <Checkbox>規約に同意する</Checkbox>
        <Field.HelperText>Field の補足文</Field.HelperText>
        <Field.ErrorText>同意が必要です</Field.ErrorText>
      </Field.Root>
      <Field.Root invalid {...readOnly(true)}>
        <Field.Label>通知</Field.Label>
        <Checkbox.Group>
          <Checkbox>メール</Checkbox>
          <Checkbox description="端末に表示">プッシュ</Checkbox>
        </Checkbox.Group>
        <Field.ErrorText>1 つ以上選択してください</Field.ErrorText>
      </Field.Root>
    </div>
  );
}

/** 値を部品に任せるもの、使う側が持つもの、変更を断るものを、1 つのフォームに置く */
function Form() {
  const [agreed, setAgreed] = useState(true);
  const [calls, setCalls] = useState(0);
  const [locked, setLocked] = useState(true);
  const [sent, setSent] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new URLSearchParams(new FormData(event.currentTarget)).toString());
      }}
    >
      <Checkbox name="own" defaultChecked>
        任せる
      </Checkbox>
      <Checkbox
        name="agreed"
        checked={agreed}
        onChange={(event) => setAgreed(event.target.checked)}
      >
        使う側が持つ
      </Checkbox>
      <Checkbox name="refused" checked onChange={() => setCalls((count) => count + 1)}>
        オンのまま断る
      </Checkbox>
      <Checkbox name="off" checked={false} onChange={() => {}}>
        オフのまま断る
      </Checkbox>
      <Checkbox name="required" required>
        必須
      </Checkbox>
      <Field.Root {...readOnly(locked)}>
        <Field.Label>固定</Field.Label>
        <Checkbox.Root>
          <Checkbox.Control name="locked" aria-label="読み取り専用" />
        </Checkbox.Root>
      </Field.Root>
      <Button onClick={() => setLocked(false)}>変更できるようにする</Button>
      <Button type="submit">送信</Button>
      <Button type="reset">リセット</Button>
      <button
        type="reset"
        onClick={(event) =>
          event.currentTarget.form.addEventListener("reset", (reset) => reset.preventDefault(), {
            once: true,
          })
        }
      >
        取り消すリセット
      </button>
      <span data-testid="agreed">{String(agreed)}</span>
      <span data-testid="calls">{calls}</span>
      <span data-testid="sent">{sent}</span>
    </form>
  );
}

const items = ["見積書", "請求書", "領収書"];
/** 親が値を持ち、一部選択を表示する */
function SelectAll() {
  const [selected, setSelected] = useSignal(["請求書"]);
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
      <Checkbox.Group aria-label="書類">
        {items.map((item) => (
          <Checkbox
            key={item}
            checked={selected.includes(item)}
            onChange={(event) =>
              setSelected(
                event.target.checked
                  ? [...selected, item]
                  : selected.filter((other) => other !== item),
              )
            }
          >
            {item}
          </Checkbox>
        ))}
      </Checkbox.Group>
      <span data-testid="selected">{selected.join()}</span>
    </div>
  );
}

/** <form action>。React は、送信が終わるとフォームをリセットする */
function Action() {
  const [agreed, setAgreed] = useState(false);
  const [sent, setSent] = useState(0);
  return (
    <form
      action={async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        setSent((count) => count + 1);
      }}
    >
      <Checkbox>任せる</Checkbox>
      <Checkbox checked={agreed} onChange={(event) => setAgreed(event.target.checked)}>
        使う側が持つ
      </Checkbox>
      <Button type="submit">送信</Button>
      <span data-testid="count">{sent}</span>
    </form>
  );
}

export const markup = { Display, Form, SelectAll };
export const scenes = { Action };
