// 値を signal でそのまま渡すフォームの部品の見本。React では、ふつうの状態を渡す
import { Checkbox, NumberInput, PasswordInput, RadioGroup, Switch } from "ui";
import { useDirect } from "lib";

const plans = [
  { label: "月払い", value: "monthly" },
  { label: "年払い", value: "yearly" },
];

function Direct() {
  const [checked, setChecked] = useDirect(false);
  const [mixed, setMixed] = useDirect(true);
  const [plan, setPlan] = useDirect("monthly");
  const [items, setItems] = useDirect(plans);
  const [price, setPrice] = useDirect("1000");
  const [max, setMax] = useDirect(100000);
  const [on] = useDirect(true);
  const [month] = useDirect("monthly");
  const [fixed] = useDirect("500");
  const [last, setLast] = useDirect("");
  const receive = (event) => setChecked(event.currentTarget.checked);
  return (
    <main>
      <form onSubmit={(event) => event.preventDefault()}>
        <Checkbox checked={checked} onChange={receive}>
          同意する
        </Checkbox>
        <Switch checked={checked} onChange={receive}>
          受け取る
        </Switch>
        <Checkbox checked={on} indeterminate={mixed} onChange={() => setLast("Checkbox")}>
          断る Checkbox
        </Checkbox>
        <Switch checked={on} onChange={() => setLast("Switch")}>
          断る Switch
        </Switch>
        <RadioGroup
          label="支払い"
          name="plan"
          items={items}
          value={plan}
          onChange={(event) => setPlan(event.target.value)}
        />
        <RadioGroup
          label="断る支払い"
          name="refused"
          items={plans}
          value={month}
          onChange={(event) => setLast(event.target.value)}
        />
        <NumberInput
          aria-label="単価"
          name="price"
          max={max}
          value={price}
          onValueChange={({ value }) => setPrice(value)}
        />
        <NumberInput
          aria-label="断る単価"
          value={fixed}
          onValueChange={({ value }) => setLast(value)}
        />
        <PasswordInput aria-label="パスワード" />
        <button type="reset">リセット</button>
        <button type="submit">送信</button>
      </form>
      <button onClick={() => setChecked(true)}>オンにする</button>
      <button onClick={() => setMixed(false)}>一部選択をやめる</button>
      <button onClick={() => setPlan("yearly")}>年払いにする</button>
      <button onClick={() => setPlan(null)}>未選択にする</button>
      <button onClick={() => setItems([...plans, { label: "その他", value: "other" }])}>
        支払いを増やす
      </button>
      <button onClick={() => setPrice("2000")}>2000 にする</button>
      <button onClick={() => setMax(1500)}>上限を下げる</button>
      <output data-testid="last">{last}</output>
      <output data-testid="price">{price}</output>
      <output data-testid="plan">{plan}</output>
    </main>
  );
}

export const markup = {};
export const scenes = { Direct };
