// DatePicker の見本
import { Button, DatePicker, Dialog, Field } from "ui";
import { classes, readOnly, useDirect, useRef, useSignal, useState } from "lib";

const Picker = ({ label, input, trigger, children, ...props }) => (
  <DatePicker.Root {...props}>
    {label && <DatePicker.Label>{label}</DatePicker.Label>}
    <DatePicker.Control>
      <DatePicker.Input {...input} />
      {props.selectionMode === "range" && (
        <>
          <DatePicker.RangeSeparator />
          <DatePicker.Input index={1} />
        </>
      )}
      <DatePicker.Trigger {...trigger} />
    </DatePicker.Control>
    <DatePicker.Content />
    {children}
  </DatePicker.Root>
);

const Display = () => (
  <div>
    <Picker label="空" />
    <Picker
      label="値あり"
      defaultValue={["2026-12-28"]}
      size="sm"
      name="issued"
      id="issued"
      {...classes("wide")}
      style={{ width: 240 }}
      data-testid="issued"
    />
    <Picker
      label="期間"
      selectionMode="range"
      defaultValue={["2026-12-08", "2026-12-24"]}
      name="period"
      form="other"
    />
    <Picker label="片方だけの期間" selectionMode="range" defaultValue={["", "2026-12-24"]} />
    <Picker label="無効" disabled defaultValue={["2026-12-28"]} name="disabled" />
    <Picker label="読み取り専用" {...readOnly(true)} defaultValue={["2026-12-28"]} />
    <Picker label="エラー" invalid required />
    <Picker
      input={{ "aria-label": "名前を直接渡す" }}
      trigger={{ "aria-label": "名前を直接渡したボタン" }}
    />
    <Field.Root required invalid>
      <Field.Label>支払期限</Field.Label>
      <Picker />
      <Field.HelperText>補足文</Field.HelperText>
      <Field.ErrorText>入力してください</Field.ErrorText>
    </Field.Root>
    <Field.Root disabled>
      <Field.Label>無効な欄</Field.Label>
      <Picker selectionMode="range" />
    </Field.Root>
    <Field.Root {...readOnly(true)}>
      <Field.Label>変更できない欄</Field.Label>
      <Picker defaultValue={["2026-12-28"]} />
    </Field.Root>
    <DatePicker.Root>
      <DatePicker.Control {...classes("custom-control")}>
        <DatePicker.Input aria-label="ボタンを差し替える" placeholder="日付" />
        <DatePicker.Trigger asChild>
          <Button {...classes("custom")}>選択</Button>
        </DatePicker.Trigger>
      </DatePicker.Control>
      <DatePicker.Content>描かれない</DatePicker.Content>
    </DatePicker.Root>
  </div>
);

/** HTML を比べる見本 */
export const markup = { Display };

/** 値を部品に任せる場合、使う側が持つ場合、変更を断る場合 */
function Values() {
  const [value, setValue] = useSignal(["2026-12-28"]);
  const [log, setLog] = useState([]);
  const [calls, setCalls] = useState(0);
  return (
    <main>
      <Picker
        label="任せる"
        onValueChange={(details) => setLog((all) => [...all, details.value.join("〜")])}
      />
      <output data-testid="log">{log.join(",")}</output>
      <Picker label="値を持つ" value={value} onValueChange={(details) => setValue(details.value)} />
      <output data-testid="value">{JSON.stringify(value)}</output>
      <Button onClick={() => setValue(["2027-03-05"])}>別の値にする</Button>
      <Button onClick={() => setValue([])}>空にする</Button>
      <Picker
        label="断る"
        value={["2026-12-10"]}
        onValueChange={() => setCalls((count) => count + 1)}
      />
      <output data-testid="calls">{calls}</output>
      <Picker label="期間" selectionMode="range" />
      <Picker label="範囲" min="2026-11-15" max="2027-01-10" defaultValue={["2026-12-28"]} />
      <Picker label="範囲の外" min="2026-11-15" max="2027-01-10" defaultValue={["2026-09-30"]} />
      <Picker label="変更できない" {...readOnly(true)} defaultValue={["2026-12-28"]} />
      <p>外側</p>
    </main>
  );
}

/** 値と設定を、signal のまま渡す */
function Direct() {
  const [value, setValue] = useDirect(["2026-12-28"]);
  const [min, setMin] = useDirect("2026-12-05");
  const [disabled, setDisabled] = useDirect(false);
  const [locked, setLocked] = useDirect(false);
  const [required, setRequired] = useDirect(false);
  const [invalid, setInvalid] = useDirect(false);
  return (
    <main>
      <Picker
        label="直接"
        name="direct"
        value={value}
        onValueChange={(details) => setValue(details.value)}
        min={min}
        disabled={disabled}
        {...readOnly(locked)}
        required={required}
        invalid={invalid}
      />
      <Button onClick={() => setValue(["2027-03-05"])}>値を変える</Button>
      <Button onClick={() => setMin("2027-03-03")}>最小を変える</Button>
      <Button
        onClick={() => {
          setRequired(true);
          setInvalid(true);
        }}
      >
        エラーにする
      </Button>
      <Button onClick={() => setLocked(true)}>読み取り専用にする</Button>
      <Button onClick={() => setDisabled(true)}>無効にする</Button>
    </main>
  );
}

/** 使う側が渡した処理と属性 */
function Handlers() {
  const [log, setLog] = useState([]);
  const [isShown, setIsShown] = useState(true);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const triggerRef = useRef(null);
  const contentRef = useRef(null);
  const add = (name) => setLog((all) => [...all, name]);
  return (
    <main>
      <output data-testid="log">{log.join(",")}</output>
      <Button
        onClick={() =>
          setLog(
            [rootRef, inputRef, triggerRef, contentRef].map(
              (ref) => ref.current?.dataset.part ?? "なし",
            ),
          )
        }
      >
        ref を読む
      </Button>
      <Button onClick={() => setLog([])}>記録を消す</Button>
      <Button onClick={() => setIsShown(false)}>外す</Button>
      {isShown && (
        // Hono では、並んでいる同じ部品のすべてに key がないと、外したときに次の DatePicker が状態を引き継ぐ
        <DatePicker.Root key="handlers" ref={rootRef} defaultValue={["2026-12-28"]}>
          <DatePicker.Control onClick={() => add("枠")}>
            <DatePicker.Input
              ref={inputRef}
              aria-label="処理を渡す"
              onChange={(event) => add(`入力 ${event.currentTarget.value}`)}
              onKeyDown={(event) => event.key === "F2" && add("キー")}
              onBlur={() => add("離れる")}
            />
            <DatePicker.Trigger
              ref={triggerRef}
              aria-label="開く"
              title="カレンダー"
              onClick={() => add("開く")}
            />
          </DatePicker.Control>
          <DatePicker.Content
            ref={contentRef}
            data-testid="中身"
            {...classes("calendar")}
            onKeyDown={(event) => event.key === "F2" && add("中のキー")}
          />
        </DatePicker.Root>
      )}
      <DatePicker.Root key="refused">
        <DatePicker.Control>
          <DatePicker.Input aria-label="開かない" onKeyDown={(event) => event.preventDefault()} />
          <DatePicker.Trigger aria-label="断るボタン" onClick={(event) => event.preventDefault()} />
        </DatePicker.Control>
        <DatePicker.Content />
      </DatePicker.Root>
      <DatePicker.Root key="replaced">
        <DatePicker.Control>
          <DatePicker.Input aria-label="差し替え" />
          <DatePicker.Trigger asChild>
            <Button onClick={() => add("差し替えたボタン")}>選択</Button>
          </DatePicker.Trigger>
        </DatePicker.Control>
        <DatePicker.Content>
          <p>自由な中身</p>
          <button type="button">中のボタン</button>
        </DatePicker.Content>
      </DatePicker.Root>
    </main>
  );
}

function Form() {
  const [sent, setSent] = useState("");
  return (
    <main>
      <form
        id="invoice"
        onSubmit={(event) => {
          event.preventDefault();
          setSent(
            decodeURIComponent(new URLSearchParams(new FormData(event.currentTarget)).toString()),
          );
        }}
      >
        <Field.Root required>
          <Field.Label>発行日</Field.Label>
          <Picker name="issued" defaultValue={["2026-12-01"]} />
        </Field.Root>
        <Field.Root>
          <Field.Label>集計期間</Field.Label>
          <Picker name="period" selectionMode="range" />
        </Field.Root>
        <Button type="submit">送信</Button>
        <Button type="reset" emphasis="outline">
          リセット
        </Button>
      </form>
      <Field.Root>
        <Field.Label>フォームの外</Field.Label>
        <Picker name="outside" form="invoice" />
      </Field.Root>
      <output data-testid="sent">{sent}</output>
    </main>
  );
}

function InDialog() {
  return (
    <main>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button>日付の変更</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>日付の変更</Dialog.Title>
          <Field.Root>
            <Field.Label>変更後の日付</Field.Label>
            <Picker defaultValue={["2026-12-28"]} />
          </Field.Root>
        </Dialog.Content>
      </Dialog.Root>
    </main>
  );
}

/** 操作を確かめる画面 */
export const scenes = { Values, Direct, Handlers, Form, InDialog };
