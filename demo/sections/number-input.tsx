import { useState } from "react";
import {
  Button,
  Field,
  NumberInput,
  type InputSize,
  type NumberInputProps,
} from "@design-css/react";
import { Item } from "../item";

/** 使う側に渡す値を、欄の下に表示する */
function Controlled({
  label,
  initial = "",
  ...props
}: NumberInputProps & { label: string; initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <NumberInput {...props} value={value} onValueChange={(details) => setValue(details.value)} />
      <Field.HelperText>
        値: <span data-testid={label}>{JSON.stringify(value)}</span>
      </Field.HelperText>
    </Field.Root>
  );
}

const lines = [
  { id: "a", name: "設計", price: "180000" },
  { id: "b", name: "実装", price: "420000" },
];

/** 入力に合わせて合計を計算し、別の見積書を開くと値を入れ替える */
function Lines() {
  const [prices, setPrices] = useState(lines.map((line) => line.price));
  const total = prices.reduce((sum, price) => sum + BigInt(/^\d+$/.test(price) ? price : 0), 0n);
  return (
    <>
      {lines.map((line, index) => (
        <Field.Root key={line.id}>
          <Field.Label>{line.name}</Field.Label>
          <NumberInput
            unit="円"
            value={prices[index]}
            onValueChange={({ value }) =>
              setPrices((all) => all.map((price, i) => (i === index ? value : price)))
            }
          />
        </Field.Root>
      ))}
      <p>
        合計 <span data-testid="total">¥{total.toLocaleString("ja-JP")}</span>
      </p>
      <div>
        <Button
          emphasis="outline"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setPrices(["50000", "70000"])}
        >
          別の見積書を表示
        </Button>
      </div>
    </>
  );
}

function FormSample({ noValidate }: { noValidate?: boolean }) {
  const [result, setResult] = useState("");
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 送信のショートカット。操作は中の入力欄で受け付ける
    <form
      className="stretch"
      data-testid={noValidate ? "novalidate-form" : "number-form"}
      noValidate={noValidate}
      onSubmit={(event) => {
        event.preventDefault();
        setResult(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
      // ショートカットで、欄を離れずに送信する画面
      onKeyDown={(event) => {
        if (event.key === "F2") event.currentTarget.requestSubmit();
      }}
    >
      <Field.Root required>
        <Field.Label>
          請求金額
          <Field.RequiredIndicator />
        </Field.Label>
        <NumberInput
          name="amount"
          unit="円"
          min={1}
          max="99999999999999999999"
          defaultValue="1280000"
        />
      </Field.Root>
      <Field.Root readOnly>
        <Field.Label>消費税</Field.Label>
        <NumberInput name="tax" unit="円" defaultValue="128000" />
      </Field.Root>
      <Field.Root disabled>
        <Field.Label>源泉徴収</Field.Label>
        <NumberInput name="withholding" unit="円" defaultValue="0" />
      </Field.Root>
      <div>
        <Button type="submit">送信</Button>{" "}
        <Button type="reset" emphasis="outline">
          リセット
        </Button>
      </div>
      <output>{result}</output>
    </form>
  );
}

const sizes: InputSize[] = ["xs", "sm", "md", "lg"];

export function NumberInputSection() {
  return (
    <section id="number-input">
      <h2>NumberInput</h2>
      <Item title="標準">
        <div className="fields">
          <Controlled label="金額" unit="円" initial="1280000" />
          <Controlled label="人数" />
        </div>
      </Item>
      <Item title="allowNegative・fractionDigits">
        <div className="fields">
          <Controlled label="調整額" unit="円" allowNegative initial="-1234" />
          <Controlled label="割引率" unit="%" fractionDigits={2} max={100} initial="12.5" />
        </div>
      </Item>
      <Item title="合計の計算">
        <div className="fields">
          <Lines />
        </div>
      </Item>
      <Item title="size: xs / sm / md / lg">
        <div className="fields">
          {sizes.map((size) => (
            <NumberInput
              key={size}
              size={size}
              unit="円"
              aria-label={`金額（${size}）`}
              defaultValue="1280000"
            />
          ))}
        </div>
      </Item>
      <Item title="無効・読み取り専用・エラー">
        <div className="fields">
          <NumberInput disabled unit="円" aria-label="金額（無効）" defaultValue="1280000" />
          <NumberInput
            readOnly
            unit="円"
            aria-label="金額（読み取り専用）"
            defaultValue="1280000"
          />
          <NumberInput invalid unit="円" aria-label="金額（エラー）" placeholder="0" />
        </div>
      </Item>
      <Item title="送信とリセット">
        <FormSample />
      </Item>
      <Item title="noValidate">
        <FormSample noValidate />
      </Item>
    </section>
  );
}
