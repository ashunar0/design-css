// Steps の見本
import { Actions, Button, Steps } from "ui";
import { classes, useSignal, useState } from "lib";

const names = ["ファイル選択", "内容確認", "完了"];

const Markup = () => (
  <div>
    <Steps steps={names} />
    <Steps steps={names} defaultStep={1} {...classes("wide")} id="steps" />
    <Steps steps={names} step={3} />
    <Steps.Root linear={false} defaultStep={1}>
      <Steps.List aria-label="会社の設定">
        <Steps.Item index={0}>
          <Steps.Trigger>
            <Steps.Indicator>1</Steps.Indicator>
            <span>会社情報</span>
          </Steps.Trigger>
        </Steps.Item>
        <Steps.Item index={1}>
          <Steps.Trigger>
            <Steps.Indicator>2</Steps.Indicator>
            <span>銀行口座</span>
          </Steps.Trigger>
        </Steps.Item>
        <Steps.Item index={2}>
          <Steps.Trigger disabled>
            <Steps.Indicator>3</Steps.Indicator>
            <span>確認</span>
          </Steps.Trigger>
        </Steps.Item>
      </Steps.List>
      <Steps.Content index={0}>会社情報の入力欄</Steps.Content>
      <Steps.Content index={1}>銀行口座の入力欄</Steps.Content>
      <Steps.Content index={2} aria-label="最後の確認">
        確認の内容
      </Steps.Content>
    </Steps.Root>
  </div>
);

/** 使う側が段階を持つ。2 つ目の中身は、その段階の間だけ描く */
const flow = (useValue) =>
  function Flow() {
    const [step, setStep] = useValue(0);
    return (
      <Steps steps={names} step={step}>
        <Steps.Content index={0}>
          <input aria-label="取り込み名" />
          <Actions>
            <Button onClick={() => setStep(1)}>次へ</Button>
          </Actions>
        </Steps.Content>
        <Steps.Content index={1}>
          {step === 1 && (
            <Actions>
              <Button emphasis="outline" onClick={() => setStep(0)}>
                戻る
              </Button>
              <Button onClick={() => setStep(3)}>取り込む</Button>
            </Actions>
          )}
        </Steps.Content>
        <Steps.Content index={3} aria-label="取り込み完了">
          <Button onClick={() => setStep(0)}>続けて取り込む</Button>
        </Steps.Content>
      </Steps>
    );
  };

/** 段階を押して移動する */
function Free() {
  const [log, setLog] = useState([]);
  const [focus, setFocus] = useState("");
  const add = (text) => setLog((log) => [...log, text]);
  const list = (
    <Steps.List>
      {names.map((name, index) => (
        <Steps.Item key={name} index={index}>
          <Steps.Trigger
            disabled={index === 2}
            onClick={(event) => {
              if (event.altKey) event.preventDefault();
            }}
          >
            <Steps.Indicator>{index + 1}</Steps.Indicator>
            <span>{name}</span>
          </Steps.Trigger>
        </Steps.Item>
      ))}
    </Steps.List>
  );
  return (
    <main>
      <Steps.Root
        linear={false}
        data-testid="own"
        onStepChange={({ step }) => add(`任せる ${step}`)}
      >
        {list}
        <Steps.Content index={0} onFocus={() => setFocus("入った")} onBlur={() => setFocus("出た")}>
          <input aria-label="中の入力欄" />
        </Steps.Content>
        <Steps.Content index={1}>確認の内容</Steps.Content>
      </Steps.Root>
      <Steps.Root
        linear={false}
        data-testid="refused"
        step={0}
        onStepChange={({ step }) => add(`断る ${step}`)}
      >
        {list}
        <Steps.Content index={0}>最初の中身</Steps.Content>
        <Steps.Content index={1}>次の中身</Steps.Content>
      </Steps.Root>
      <output data-testid="log">{log.join()}</output>
      <output data-testid="focus">{focus}</output>
    </main>
  );
}

export const markup = { Markup, Flow: flow(useState) };
export const scenes = { Signal: flow(useSignal), Free };
