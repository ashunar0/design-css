// NumberInput の見本
import { Button, Field, NumberInput } from "ui";
import { classes, readOnly, useSignal, useState } from "lib";

function Display() {
  return (
    <div>
      <NumberInput aria-label="標準" />
      <NumberInput
        aria-label="金額"
        unit="円"
        defaultValue="1280000"
        name="amount"
        size="sm"
        placeholder="0"
        aria-describedby="note"
        {...classes("wide")}
      />
      <NumberInput aria-label="割引率" unit="%" fractionDigits={2} max={100} defaultValue="12.5" />
      <NumberInput aria-label="調整額" allowNegative defaultValue="-1234" />
      <NumberInput aria-label="無効" disabled name="off" defaultValue="10" />
      <NumberInput aria-label="エラー" invalid {...readOnly(false)} />
      <NumberInput aria-label="aria-invalid だけの指定" aria-invalid="true" />
      <Field.Root required invalid {...readOnly(true)}>
        <Field.Label>請求金額</Field.Label>
        <NumberInput unit="円" defaultValue="5000" />
        <Field.HelperText>税込の金額</Field.HelperText>
        <Field.ErrorText>金額を入力してください</Field.ErrorText>
      </Field.Root>
    </div>
  );
}

/** 親の signal が値を持つもの、変更を断るもの、部品に任せるもの */
function Form() {
  const [price, setPrice] = useSignal("180000");
  const [calls, setCalls] = useState(0);
  const [sent, setSent] = useState("");
  return (
    <div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 送信のショートカット */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(new URLSearchParams(new FormData(event.currentTarget)).toString());
        }}
        onKeyDown={(event) => {
          if (event.key === "F2") event.currentTarget.requestSubmit();
        }}
      >
        <Field.Root required>
          <Field.Label>請求金額</Field.Label>
          <NumberInput name="amount" unit="円" min={1} defaultValue="1280000" />
        </Field.Root>
        <Field.Root>
          <Field.Label>単価</Field.Label>
          <NumberInput
            name="price"
            unit="円"
            value={price}
            onValueChange={({ value }) => setPrice(value)}
          />
        </Field.Root>
        <NumberInput
          aria-label="断る"
          name="refused"
          value="500"
          onValueChange={() => setCalls((count) => count + 1)}
        />
        <Field.Root disabled>
          <Field.Label>源泉徴収</Field.Label>
          <NumberInput name="withholding" defaultValue="0" />
        </Field.Root>
        <Button type="submit">送信</Button>
        <Button type="reset">リセット</Button>
      </form>
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setPrice("50000")}
      >
        別の値にする
      </button>
      <span data-testid="price">{price}</span>
      <span data-testid="calls">{calls}</span>
      <span data-testid="sent">{sent}</span>
    </div>
  );
}

export const markup = { Display, Form };
export const scenes = {};
