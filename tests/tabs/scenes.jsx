// Tabs の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Tabs } from "#ui/tabs";

const names = { basic: "基本情報", invoice: "請求書", closed: "停止中", memo: "メモ" };

export const Sample = ({ label, ...props }) => (
  <Tabs.Root {...props}>
    <Tabs.List aria-label={label}>
      {Object.entries(names).map(([value, name]) => (
        <Tabs.Trigger key={value} value={value} disabled={value === "closed"}>
          {name}
        </Tabs.Trigger>
      ))}
    </Tabs.List>
    {Object.entries(names).map(([value, name]) => (
      <Tabs.Content key={value} value={value}>
        {name}の中身
      </Tabs.Content>
    ))}
  </Tabs.Root>
);

export const Uncontrolled = () => <Sample label="値を任せる" defaultValue="basic" />;
export const Refused = () => <Sample label="変更を断る" value="basic" />;

export function Controlled() {
  const [value, setValue] = useState("basic");
  return (
    <div>
      <Sample label="値を持つ" value={value} onValueChange={(details) => setValue(details.value)} />
      <output>{value}</output>
      <button type="button" onClick={() => setValue("memo")}>
        メモに移動
      </button>
    </div>
  );
}
