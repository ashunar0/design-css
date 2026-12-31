// Steps の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Steps } from "#ui/steps";

const names = ["ファイル選択", "内容確認", "完了"];

/** 「次へ」のボタンを、段階の中身の中に置く。2 つ目の中身は、その段階の間だけ描く */
export function Flow() {
  const [step, setStep] = useState(0);
  const button = (name, next, style) => (
    <button type="button" style={style} onClick={() => setStep(next)}>
      {name}
    </button>
  );
  return (
    <Steps steps={names} step={step}>
      <Steps.Content index={0}>{button("次へ", 1)}</Steps.Content>
      <Steps.Content index={1}>{step === 1 && button("取り込む", 3)}</Steps.Content>
      <Steps.Content index={3} aria-label="取り込み完了">
        {button("続けて取り込む", 0)}
      </Steps.Content>
    </Steps>
  );
}

/** 画面より長い中身の、下端に「次へ」を置く */
export function Long() {
  const [step, setStep] = useState(0);
  return (
    <Steps steps={names} step={step}>
      <Steps.Content index={0} style={{ paddingTop: "1800px" }}>
        <button type="button" onClick={() => setStep(1)}>
          次へ
        </button>
      </Steps.Content>
      <Steps.Content index={1} style={{ minHeight: "2000px" }}>
        確認の内容
      </Steps.Content>
    </Steps>
  );
}

const Free = ({ label, ...props }) => (
  <Steps.Root linear={false} {...props}>
    <Steps.List aria-label={label}>
      {names.map((name, index) => (
        <Steps.Item key={name} index={index}>
          <Steps.Trigger
            disabled={index === 2}
            onClick={(event) => event.altKey && event.preventDefault()}
          >
            <Steps.Indicator>{index + 1}</Steps.Indicator>
            <span>{name}</span>
          </Steps.Trigger>
        </Steps.Item>
      ))}
    </Steps.List>
    <Steps.Content index={0}>最初の中身</Steps.Content>
    <Steps.Content index={1}>次の中身</Steps.Content>
  </Steps.Root>
);

/** 段階を押して移動する。変更の知らせを、続けて表示する */
const Logged = (props) => {
  const [log, setLog] = useState("");
  return (
    <div>
      <Free label="手順" onStepChange={({ step }) => setLog((log) => `${log}${step}`)} {...props} />
      <output>{log}</output>
    </div>
  );
};
export const Pressable = () => <Logged />;
export const Refused = () => <Logged step={0} />;

/** 短い書き方と、同じ内容を組み立てる書き方 */
export const Short = () => (
  <Steps steps={names} defaultStep={1}>
    <Steps.Content index={1}>次の中身</Steps.Content>
  </Steps>
);
export const Composed = () => (
  <Steps.Root defaultStep={1}>
    <Steps.List>
      {names.map((name, index) => (
        <Steps.Item key={name} index={index}>
          <Steps.Trigger>
            <Steps.Indicator>{index + 1}</Steps.Indicator>
            <span>{name}</span>
          </Steps.Trigger>
        </Steps.Item>
      ))}
    </Steps.List>
    <Steps.Content index={1}>次の中身</Steps.Content>
  </Steps.Root>
);
