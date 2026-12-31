// zag-hono-jsx の例（packages/zag-hono-jsx/example/）を使う見本。Hono 版だけで使う
/* oxlint-disable react/immutability -- Hono の signal は、value に代入して変える */
import { signal } from "hono/jsx/signal";
import { Select } from "../../packages/zag-hono-jsx/example/select";

export const Preselected = () => <Select label="都市" items={["東京", "大阪"]} value={["大阪"]} />;

export function Controlled() {
  const value = signal([]);
  return (
    <div>
      <Select
        label="都市"
        items={["東京", "大阪", "福岡"]}
        value={value}
        onValueChange={(next) => (value.value = next)}
      />
      <output>{value}</output>
      <button type="button" onClick={() => (value.value = ["福岡"])}>
        福岡に変更
      </button>
    </div>
  );
}
