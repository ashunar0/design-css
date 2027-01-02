import { useState } from "react";
import { Button, Card, Dialog, Field, Slider, type SliderProps } from "@design-css/react";
import { Item } from "../item";

const yen: Intl.NumberFormatOptions = { style: "currency", currency: "JPY" };

function Controlled(props: SliderProps & { initial: number[] }) {
  const { initial, ...rest } = props;
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  return (
    <div className="stretch">
      <Slider
        {...rest}
        value={value}
        onValueChange={(details) => setValue(details.value)}
        onValueChangeEnd={(details) => setSaved(details.value)}
      />
      <p>
        値: {JSON.stringify(value)} / 確定: {JSON.stringify(saved)}
      </p>
    </div>
  );
}

function FormSample() {
  const [result, setResult] = useState("");
  return (
    <form
      className="stretch"
      onSubmit={(event) => {
        event.preventDefault();
        setResult(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
    >
      <Field.Root>
        <Field.Label>値引き率</Field.Label>
        <Slider name="discount" showValue max={50} step={5} defaultValue={[10]} />
        <Field.HelperText>次回の請求から反映されます。</Field.HelperText>
      </Field.Root>
      <Field.Root invalid>
        <Field.Label>予算</Field.Label>
        <Slider
          name="budget"
          showValue
          max={100000}
          step={1000}
          defaultValue={[20000, 80000]}
          formatOptions={yen}
        />
        <Field.ErrorText>上限は 50,000 円以下に設定してください。</Field.ErrorText>
      </Field.Root>
      <div className="row">
        <Button type="submit">送信</Button>
        <Button type="reset" emphasis="outline">
          リセット
        </Button>
      </div>
      <output>{result}</output>
    </form>
  );
}

const Price = () => (
  <Slider
    label="価格帯"
    showValue
    max={100000}
    step={1000}
    defaultValue={[20000, 80000]}
    formatOptions={yen}
    marks={[0, 50000, 100000]}
  />
);

export const SliderSection = () => (
  <section id="slider">
    <h2>Slider</h2>
    <Item title="1 つの値">
      <Controlled label="音量" showValue initial={[40]} />
    </Item>
    <Item title="範囲">
      <Controlled
        label="価格帯"
        showValue
        initial={[20000, 80000]}
        max={100000}
        step={1000}
        formatOptions={yen}
      />
    </Item>
    <Item title="目盛り">
      <div className="stretch">
        <Slider label="進捗" showValue defaultValue={[25]} marks={[0, 25, 50, 75, 100]} />
        <Slider
          label="画質"
          min={1}
          max={3}
          defaultValue={[2]}
          marks={[
            { value: 1, label: "低" },
            { value: 2, label: "標準" },
            { value: 3, label: "高" },
          ]}
        />
      </div>
    </Item>
    <Item title="名前を表示しない">
      <div className="stretch">
        <Slider aria-label="音量" defaultValue={[40]} />
        <Slider aria-label="音量（値を表示）" showValue defaultValue={[100]} marks={[0, 50, 100]} />
      </div>
    </Item>
    <Item title="状態">
      <div className="stretch">
        <Slider label="無効" showValue disabled defaultValue={[40]} marks={[0, 100]} />
        <Slider label="読み取り専用" showValue readOnly defaultValue={[20, 60]} />
        <Slider label="エラー" showValue invalid defaultValue={[40]} />
        <Slider label="両端" showValue defaultValue={[0, 100]} />
        <Slider label="重なったつまみ" showValue defaultValue={[50, 50]} />
      </div>
    </Item>
    <Item title="送信とリセット">
      <FormSample />
    </Item>
    <Item title="Card と Dialog の中">
      <div className="stretch">
        <Card.Root>
          <Card.Body>
            <Price />
          </Card.Body>
        </Card.Root>
        <div>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">価格帯を設定</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.CloseButton />
              <Dialog.Title>価格帯の設定</Dialog.Title>
              <Dialog.Body>
                <Price />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </div>
    </Item>
  </section>
);
