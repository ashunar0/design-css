// Switch の見本
import { Button, Field, Switch } from "ui";
import { classes, readOnly, useSignal, useState } from "lib";

function Display() {
  return (
    <div>
      <Switch>短い書き方</Switch>
      <Switch
        defaultChecked
        name="news"
        value="weekly"
        {...classes("box")}
        style={{ color: "red" }}
      >
        オン
      </Switch>
      <Switch description="補足文" invalid required>
        補足文のある項目
      </Switch>
      <Switch disabled>無効</Switch>
      <Switch aria-label="ラベルなし" {...readOnly(true)} defaultChecked />
      <Switch.Root>
        <Switch.Control aria-describedby="note" checked onChange={() => {}} />
        <Switch.Label id="own-label">組み立てる書き方</Switch.Label>
        <Switch.Description id="own-description">id を指定した補足文</Switch.Description>
      </Switch.Root>
      <Field.Root required invalid>
        <Field.Label>公開設定</Field.Label>
        <Switch description="取引先が閲覧できます">社外に公開する</Switch>
        <Field.HelperText>Field の補足文</Field.HelperText>
        <Field.ErrorText>公開してください</Field.ErrorText>
      </Field.Root>
    </div>
  );
}

function Settings() {
  const [notify, setNotify] = useSignal(true);
  const [calls, setCalls] = useState(0);
  const [locked, setLocked] = useState(true);
  const [sent, setSent] = useState("");
  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(new URLSearchParams(new FormData(event.currentTarget)).toString());
        }}
      >
        <Switch name="own" defaultChecked>
          任せる
        </Switch>
        <Switch
          name="notify"
          checked={notify}
          onChange={(event) => setNotify(event.target.checked)}
        >
          親の signal
        </Switch>
        <Switch name="refused" checked={false} onChange={() => setCalls((count) => count + 1)}>
          断る
        </Switch>
        <Field.Root {...readOnly(locked)}>
          <Switch name="locked">読み取り専用</Switch>
        </Field.Root>
        <Button onClick={() => setLocked(false)}>変更できるようにする</Button>
        <Button type="submit">送信</Button>
        <Button type="reset">リセット</Button>
      </form>
      <span data-testid="notify">{String(notify)}</span>
      <span data-testid="calls">{calls}</span>
      <span data-testid="sent">{sent}</span>
    </div>
  );
}

export const markup = { Display, Settings };
export const scenes = {};
