// NumberInput の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import * as library from "#jsx";
import { NumberInput } from "#ui/number-input";

/** 読み取り専用の属性は、React 版だけ O が大文字 */
const readOnly = { ["jsx" in library ? "readonly" : "readOnly"]: true };

/** サーバーの HTML を確認する見本 */
export const States = () => (
  <div>
    <NumberInput
      name="amount"
      unit="円"
      defaultValue="1280000"
      aria-label="金額"
      aria-describedby="note"
    />
    <NumberInput fractionDigits={2} defaultValue="12.5" aria-label="割引率" />
    <NumberInput allowNegative defaultValue="-1234" aria-label="調整額" />
    <NumberInput name="off" disabled defaultValue="10" aria-label="無効" />
    <NumberInput {...readOnly} aria-label="読み取り専用" />
  </div>
);

/** 使う側が値を持つ */
export function Controlled() {
  const [value, setValue] = useState("180000");
  return (
    <div>
      <NumberInput
        aria-label="単価"
        unit="円"
        value={value}
        onValueChange={(details) => setValue(details.value)}
      />
      <output>{value}</output>
      {/* 押しても、入力欄のフォーカスを残す */}
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setValue("50000")}
      >
        別の値にする
      </button>
    </div>
  );
}

export function Refused() {
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <NumberInput
        aria-label="単価"
        value="500"
        onValueChange={() => setCalls((count) => count + 1)}
      />
      <output>{calls}</output>
    </div>
  );
}

export function Limited() {
  const [max, setMax] = useState(100);
  return (
    <div>
      <NumberInput aria-label="数量" max={max} />
      <button type="button" onClick={() => setMax(200)}>
        上限を変える
      </button>
    </div>
  );
}

const read = (data) => new URLSearchParams(data).toString();

/** 送信した内容を、すべて記録する。F2 で、欄を離れずに送信する */
export function Form({ noValidate = false }) {
  const [sent, setSent] = useState([]);
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 送信のショートカット
    <form
      ref={(form) => {
        if (form) form.noValidate = noValidate;
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const data = read(new FormData(event.currentTarget));
        setSent((all) => [...all, data]);
      }}
      onKeyDown={(event) => {
        if (event.key === "F2") event.currentTarget.requestSubmit();
      }}
    >
      <NumberInput aria-label="金額" name="amount" unit="円" required defaultValue="1280000" />
      <button type="submit">送信</button>
      <button type="reset">リセット</button>
      {/* output は、リセットで中の文字が置き換わる */}
      <p role="status">{sent.join(" / ")}</p>
    </form>
  );
}
export const WithoutValidation = () => <Form noValidate />;

/** <form action>。React は、送信が終わるとフォームをリセットする */
export function Action() {
  const [sent, setSent] = useState([]);
  return (
    <form
      action={async (data) => {
        await Promise.resolve();
        setSent((all) => [...all, read(data)]);
      }}
    >
      <NumberInput aria-label="金額" name="amount" defaultValue="1280000" />
      <button type="submit">送信</button>
      <p role="status">{sent.join(" / ")}</p>
    </form>
  );
}
