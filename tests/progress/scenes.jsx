// Progress の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Progress } from "#ui/progress";

const yen = { style: "currency", currency: "JPY" };
export const Values = () => (
  <div>
    <Progress label="途中" showValue value={40} />
    <Progress label="終わりがわからない" showValue value={null} />
    <Progress label="範囲の外" showValue value={120} />
    <Progress label="0 / 0" showValue value={0 / 0} max={0} />
    <Progress label="小数" showValue value={62.5} formatOptions={{ maximumFractionDigits: 1 }} />
    <Progress label="金額" showValue value={1200} max={5000} formatOptions={yen} />
  </div>
);
export const Named = () => <Progress aria-label="添付ファイルの送信" value={70} />;

export const Short = () => <Progress label="送信中" showValue value={40} />;
export const Composed = () => (
  <Progress.Root value={40}>
    <Progress.Label>送信中</Progress.Label>
    <Progress.ValueText />
    <Progress.Track>
      <Progress.Range />
    </Progress.Track>
  </Progress.Root>
);

export function Changing() {
  const [value, setValue] = useState(null);
  return (
    <div>
      <Progress.Root value={value} max={4}>
        <Progress.ValueText />
        <Progress.Track aria-label="送信中">
          <Progress.Range style={{ color: value === 4 ? "green" : "red" }} />
        </Progress.Track>
      </Progress.Root>
      <button type="button" onClick={() => setValue(value === null ? 3 : value === 3 ? 4 : null)}>
        進める
      </button>
    </div>
  );
}
