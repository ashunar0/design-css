// Tabs の見本
import { Button, Tabs } from "ui";
import { useState } from "lib";

const names = [
  ["basic", "基本情報"],
  ["invoice", "請求書"],
  ["closed", "停止中"],
  ["memo", "メモ"],
];
const contents = names.map(([value, name]) => (
  <Tabs.Content key={value} value={value}>
    {name}の中身
  </Tabs.Content>
));
const Sample = ({ label, disabled = "closed", ...props }) => (
  <Tabs.Root {...props}>
    <Tabs.List aria-label={label}>
      <Tabs.Indicator />
      {names.map(([value, name]) => (
        <Tabs.Trigger key={value} value={value} disabled={value === disabled}>
          {name}
        </Tabs.Trigger>
      ))}
    </Tabs.List>
    {contents}
  </Tabs.Root>
);

const Markup = () => (
  <div>
    <Tabs.Root emphasis="plain" id="account" defaultValue="a b">
      <Tabs.List aria-label="アカウント">
        <Tabs.Indicator />
        <Tabs.Trigger value="a b">空白を含む値</Tabs.Trigger>
        <Tabs.Trigger value="c">次</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="a b">中身</Tabs.Content>
      <Tabs.Content value="c">次の中身</Tabs.Content>
    </Tabs.Root>
    <Sample label="縦" orientation="vertical" defaultValue="memo" />
  </div>
);

function Behavior() {
  const [value, setValue] = useState("basic");
  const [extra, setExtra] = useState(true);
  const [stopped, setStopped] = useState("");
  return (
    <main>
      <Sample label="値を任せる" defaultValue="basic" />
      <Sample label="値を持つ" value={value} onValueChange={(details) => setValue(details.value)} />
      <output data-testid="value">{value}</output>
      <Button onClick={() => setValue("memo")}>メモに移動</Button>
      <Sample label="縦" orientation="vertical" activationMode="manual" defaultValue="basic" />
      <Sample label="選択なし" />
      <Sample label="変更を断る" value="basic" />
      <Tabs.Root defaultValue="b">
        <Tabs.List aria-label="増減">
          <Tabs.Trigger value="a" onClick={(event) => event.preventDefault()}>
            選べない
          </Tabs.Trigger>
          {extra && (
            <Tabs.Trigger value="b" disabled={stopped === "b"}>
              消えるタブ
            </Tabs.Trigger>
          )}
          <Tabs.Trigger value="c">残るタブ</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Context>
          {({ value, setValue }) => <Button onClick={() => setValue("c")}>現在は {value}</Button>}
        </Tabs.Context>
      </Tabs.Root>
      <Button onClick={() => setStopped("b")}>タブを無効にする</Button>
      <Button onClick={() => setExtra(false)}>タブを消す</Button>
    </main>
  );
}

export const markup = { Markup };
export const scenes = { Behavior };
