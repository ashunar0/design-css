import { useState } from "react";
import { Actions, Button, Field, Input, Steps } from "@design-css/react";
import { Item } from "../item";

const names = ["ファイル選択", "内容確認", "完了"];

function Import() {
  const [step, setStep] = useState(0);
  return (
    <Steps steps={names} step={step}>
      <Steps.Content index={0}>
        <div style={{ display: "grid", gap: "1rem" }}>
          <Field.Root>
            <Field.Label>取り込み名</Field.Label>
            <Input />
          </Field.Root>
          <Actions>
            <Button onClick={() => setStep(1)}>次へ</Button>
          </Actions>
        </div>
      </Steps.Content>
      <Steps.Content index={1}>
        {step === 1 && (
          <>
            <p>3 件を取り込みます。</p>
            <Actions>
              <Button emphasis="outline" onClick={() => setStep(0)}>
                戻る
              </Button>
              <Button onClick={() => setStep(3)}>取り込む</Button>
            </Actions>
          </>
        )}
      </Steps.Content>
      <Steps.Content index={3} aria-label="取り込み完了">
        <p>3 件を取り込みました。</p>
        <Button emphasis="outline" onClick={() => setStep(0)}>
          続けて取り込む
        </Button>
      </Steps.Content>
    </Steps>
  );
}

export function StepsSection() {
  return (
    <section id="steps">
      <h2>Steps</h2>
      <Item title="段階の表示">
        <div className="themes">
          <Steps steps={names} step={0} />
          <Steps steps={names} step={1} />
          <Steps steps={names} step={3} />
        </div>
      </Item>
      <Item title="段階ごとの中身">
        <Import />
      </Item>
      <Item title="押して移動">
        <Steps.Root linear={false} defaultStep={1}>
          <Steps.List aria-label="会社の設定">
            {["会社情報", "銀行口座", "従業員", "確認"].map((name, index) => (
              <Steps.Item key={name} index={index}>
                <Steps.Trigger disabled={index === 3}>
                  <Steps.Indicator>{index + 1}</Steps.Indicator>
                  <span>{name}</span>
                </Steps.Trigger>
              </Steps.Item>
            ))}
          </Steps.List>
          {["会社情報", "銀行口座", "従業員"].map((name, index) => (
            <Steps.Content key={name} index={index}>
              {name}の入力欄
            </Steps.Content>
          ))}
        </Steps.Root>
      </Item>
      <Item title="長い名前と 5 つの段階">
        <Steps
          steps={["申請内容の入力", "領収書のアップロード", "承認者の選択", "内容確認", "申請完了"]}
          step={2}
        />
      </Item>
    </section>
  );
}
