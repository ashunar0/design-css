// Breadcrumbs・DescriptionList・Timeline・Progress の見本
import { Breadcrumbs, Button, DescriptionList, Progress, Timeline } from "ui";
import { classes, useState } from "lib";

const RouterLink = ({ to, children, ...props }) => (
  <a href={`#${to}`} {...props}>
    {children}
  </a>
);

const Lists = () => (
  <div>
    <Breadcrumbs>
      <Breadcrumbs.Item href="/">ホーム</Breadcrumbs.Item>
      <Breadcrumbs.Item id="router">
        <Breadcrumbs.Link asChild>
          <RouterLink to="expenses" {...classes("router-link")}>
            経費申請
          </RouterLink>
        </Breadcrumbs.Link>
      </Breadcrumbs.Item>
      <Breadcrumbs.Item current>EX-1042</Breadcrumbs.Item>
    </Breadcrumbs>
    <Breadcrumbs aria-label="取引先の位置">
      <Breadcrumbs.Item>
        <Breadcrumbs.Link href="/customers">取引先</Breadcrumbs.Link>
      </Breadcrumbs.Item>
    </Breadcrumbs>
    <DescriptionList {...classes("detail")}>
      <DescriptionList.Item term="申請者">山田 太郎</DescriptionList.Item>
      <DescriptionList.Item term={<b>金額</b>} align="center">
        12,000 円
      </DescriptionList.Item>
    </DescriptionList>
    <Timeline aria-label="承認経路">
      <Timeline.Item state="done">申請</Timeline.Item>
      <Timeline.Item state="current">承認中</Timeline.Item>
      <Timeline.Item state="rejected">差し戻し</Timeline.Item>
      <Timeline.Item>未着手</Timeline.Item>
    </Timeline>
  </div>
);

const Bars = () => (
  <div>
    <Progress label="読み込み中" showValue value={40} />
    <Progress label="終わりがわからない処理" showValue value={null} />
    <Progress aria-label="添付ファイルの送信" value={70} id="upload" />
    <Progress
      aria-labelledby="heading"
      value={1}
      max={3}
      formatOptions={{ maximumFractionDigits: 1 }}
    />
    <Progress label="範囲を超えた値" showValue value={120} />
    <Progress label="0 / 0" showValue value={0 / 0} max={0} />
    <Progress
      label="金額"
      showValue
      value={1200}
      max={5000}
      formatOptions={{ style: "currency", currency: "JPY" }}
    />
    <Progress.Root value={3} max={10}>
      <Progress.Label>取り込み</Progress.Label>
      <Progress.ValueText>3 / 10 件</Progress.ValueText>
      <Progress.Track aria-valuetext="10 件中 3 件">
        <Progress.Range style={{ backgroundColor: "red", minWidth: 4 }} />
      </Progress.Track>
    </Progress.Root>
  </div>
);

/** 左に短い書き方、右に組み立てる書き方 */
const ProgressPairs = () => (
  <main>
    <div data-pair="見出しと数字">
      <div>
        <Progress label="送信中" showValue value={40} />
      </div>
      <div>
        <Progress.Root value={40}>
          <Progress.Label>送信中</Progress.Label>
          <Progress.ValueText />
          <Progress.Track>
            <Progress.Range />
          </Progress.Track>
        </Progress.Root>
      </div>
    </div>
    <div data-pair="aria-label">
      <div>
        <Progress aria-label="送信中" value={null} />
      </div>
      <div>
        <Progress.Root value={null}>
          <Progress.Track aria-label="送信中">
            <Progress.Range />
          </Progress.Track>
        </Progress.Root>
      </div>
    </div>
  </main>
);

function Behavior() {
  const [value, setValue] = useState(null);
  const [step, setStep] = useState(0);
  const state = (index) => (index < step ? "done" : index === step ? "current" : "waiting");
  return (
    <main>
      <Progress label="送信中" showValue value={value} max={4} />
      <Progress.Root value={value} max={4}>
        <Progress.Track aria-label="色を変えた棒">
          <Progress.Range style={{ backgroundColor: value === 4 ? "green" : "red" }} />
        </Progress.Track>
      </Progress.Root>
      <Button onClick={() => setValue((value) => (value ?? 0) + 1)}>進める</Button>
      <Button onClick={() => setValue(null)}>接続し直す</Button>
      <Timeline>
        {["申請", "承認", "支払い"].map((name, index) => (
          <Timeline.Item key={name} state={state(index)}>
            {name}
          </Timeline.Item>
        ))}
      </Timeline>
      <Button onClick={() => setStep((step) => step + 1)}>承認する</Button>
      <Breadcrumbs>
        <Breadcrumbs.Item href="#home" current={step === 0}>
          ホーム
        </Breadcrumbs.Item>
        {step > 0 && <Breadcrumbs.Item current>段階 {step}</Breadcrumbs.Item>}
      </Breadcrumbs>
    </main>
  );
}

export const markup = { Lists, Bars, ProgressPairs };
export const scenes = { Behavior };
