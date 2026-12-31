// DatePicker の見本。React 版と Hono 版の両方で使う
import { useRef, useState } from "#jsx";
import * as library from "#jsx";
import { DatePicker } from "#ui/date-picker";
import { Dialog } from "#ui/dialog";
import { Field } from "#ui/field";

/** 読み取り専用の属性は、React 版だけ O が大文字 */
const readOnly = { ["jsx" in library ? "readonly" : "readOnly"]: true };

export const Picker = ({ label, input, trigger, ...props }) => (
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
  </DatePicker.Root>
);

/** サーバーの HTML を確認する見本 */
export const States = () => (
  <div>
    <Picker label="値あり" name="issued" defaultValue={["2026-12-28"]} />
    <Picker
      label="期間"
      selectionMode="range"
      name="period"
      form="other"
      defaultValue={["", "2026-12-24"]}
    />
    <Picker label="無効" name="disabled" disabled defaultValue={["2026-12-28"]} />
    <Picker label="読み取り専用" {...readOnly} defaultValue={["2026-12-28"]} />
  </div>
);

export const Single = () => (
  <div>
    <p>外側</p>
    <Picker label="支払期限" defaultValue={["2026-12-28"]} />
  </div>
);
export const Empty = () => <Picker label="支払期限" />;
export const Range = () => <Picker label="期間" selectionMode="range" />;
const limits = { min: "2026-11-15", max: "2027-01-10" };
export const Limited = () => (
  <div>
    <Picker label="納品日" {...limits} defaultValue={["2026-12-28"]} />
    <Picker label="旧契約の納品日" {...limits} defaultValue={["2026-09-30"]} />
  </div>
);

export function Controlled() {
  const [value, setValue] = useState(["2026-12-28"]);
  return (
    <div>
      <Picker label="請求日" value={value} onValueChange={(details) => setValue(details.value)} />
      <output>{value.join()}</output>
      <button type="button" onClick={() => setValue(["2027-03-05"])}>
        別の値にする
      </button>
    </div>
  );
}

export function Refused() {
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <Picker
        label="請求日"
        value={["2026-12-10"]}
        onValueChange={() => setCalls((count) => count + 1)}
      />
      <output>{calls}</output>
    </div>
  );
}

/** 使う側が渡した ref と処理 */
export function Handlers() {
  const [log, setLog] = useState([]);
  const ref = useRef(null);
  const add = (name) => setLog((all) => [...all, name]);
  return (
    <div>
      <Picker
        input={{
          ref,
          "aria-label": "入力欄",
          onChange: (event) => add(`入力 ${event.currentTarget.value}`),
          onKeyDown: (event) => event.key === "F2" && add(`キー ${ref.current.dataset.part}`),
          onBlur: () => add("離れる"),
        }}
        trigger={{ "aria-label": "開かないボタン", onClick: (event) => event.preventDefault() }}
      />
      <output>{log.join()}</output>
    </div>
  );
}

/** 送信した内容を、すべて記録する */
export function Form() {
  const [sent, setSent] = useState([]);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new URLSearchParams(new FormData(event.currentTarget)).toString();
        setSent((all) => [...all, data]);
      }}
    >
      <Picker label="発行日" name="issued" required defaultValue={["2026-12-01"]} />
      <Picker label="期間" name="period" selectionMode="range" />
      <button type="submit">送信</button>
      <button type="reset">リセット</button>
      {/* output は、リセットで中の文字が置き換わる */}
      <p role="status">{sent.join(" / ")}</p>
    </form>
  );
}

export const InDialog = () => (
  <Dialog.Root>
    <Dialog.Trigger>日付の変更</Dialog.Trigger>
    <Dialog.Content>
      <Dialog.Title>日付の変更</Dialog.Title>
      <Field.Root>
        <Field.Label>変更後の日付</Field.Label>
        <Picker defaultValue={["2026-12-28"]} />
      </Field.Root>
    </Dialog.Content>
  </Dialog.Root>
);
