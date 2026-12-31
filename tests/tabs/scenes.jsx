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
export const Vertical = () => (
  <Sample label="縦" orientation="vertical" activationMode="manual" defaultValue="basic" />
);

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

/** 選択中のタブを、無効にしたり消したりする */
export function Changing() {
  const [state, setState] = useState("");
  return (
    <div>
      <Tabs.Root defaultValue="b">
        <Tabs.List aria-label="増減">
          <Tabs.Trigger value="a" onClick={(event) => event.preventDefault()}>
            選べないタブ
          </Tabs.Trigger>
          {state !== "消す" && (
            <Tabs.Trigger value="b" disabled={state === "無効にする"}>
              消えるタブ
            </Tabs.Trigger>
          )}
          <Tabs.Trigger value="c">残るタブ</Tabs.Trigger>
        </Tabs.List>
      </Tabs.Root>
      {["無効にする", "消す"].map((name) => (
        <button key={name} type="button" onClick={() => setState(name)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** 値に空白を含む */
export const Spaces = () => (
  <Tabs.Root defaultValue="a b">
    <Tabs.List aria-label="空白を含む値">
      <Tabs.Trigger value="a b">選択中</Tabs.Trigger>
      <Tabs.Trigger value="c">次</Tabs.Trigger>
    </Tabs.List>
    <Tabs.Content value="a b">選択中の中身</Tabs.Content>
    <Tabs.Content value="c">次の中身</Tabs.Content>
  </Tabs.Root>
);
