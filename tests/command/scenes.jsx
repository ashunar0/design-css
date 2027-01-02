// Command の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Command } from "#ui/command";
import { Dialog } from "#ui/dialog";
import { Link } from "#ui/link";

export const ITEMS = [
  { label: "経費を申請", value: "new", kana: "けいひをしんせい", group: "操作", keys: ["⌘", "N"] },
  { label: "締め処理", value: "close", kana: "しめしょり", group: "操作", disabled: true },
  { label: "申請一覧", value: "list", kana: "しんせいいちらん", group: "ページ" },
  { label: "取引先", value: "clients", kana: "とりひきさき", group: "ページ" },
];

export function Basic(props) {
  const [selected, setSelected] = useState([]);
  const [sent, setSent] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSent(sent + 1);
      }}
    >
      <Command
        items={ITEMS}
        keywords={(item) => item.kana}
        aria-label="コマンド"
        onSelect={({ value }) => setSelected([...selected, value])}
        {...props}
      />
      <output>{selected.join(",")}</output>
      <p>送信 {sent}</p>
    </form>
  );
}

/** ボタンで開き、選択すると閉じる */
export function InDialog() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState("");
  return (
    <>
      <button onClick={() => setOpen(true)}>開く</button>
      <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)} unmountOnExit>
        <Dialog.Content aria-label="コマンド">
          <Command
            items={ITEMS}
            aria-label="検索"
            onSelect={({ value }) => {
              setOpen(false);
              setSelected(value);
            }}
          />
        </Dialog.Content>
      </Dialog.Root>
      <output>{selected}</output>
    </>
  );
}

/** サーバーで検索する。結果はボタンで届ける */
export function Server() {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  return (
    <>
      <Command
        items={items}
        filter={false}
        loading={loading}
        aria-label="取引先"
        onInputValueChange={({ inputValue }) => {
          setQuery(inputValue);
          setLoading(true);
        }}
      />
      <button
        onClick={() => {
          setItems([1, 2].map((n) => ({ label: `${query}商事 ${n}`, value: `${query}${n}` })));
          setLoading(false);
        }}
      >
        結果を届ける
      </button>
      <button
        onClick={() => {
          setItems([]);
          setLoading(false);
        }}
      >
        結果なしを届ける
      </button>
    </>
  );
}

/** 組み立てる形。項目はリンク */
export const Links = () => (
  <Command.Root>
    <Command.Input aria-label="ページ" />
    <Command.List>
      {["一覧", "設定"].map((name) => (
        <Command.Item key={name} value={name} asChild>
          <a href={`#${name}`}>{name}</a>
        </Command.Item>
      ))}
      <Command.Item value="ヘルプ" asChild>
        <Link href="#ヘルプ">ヘルプ</Link>
      </Command.Item>
    </Command.List>
    <Command.Empty />
  </Command.Root>
);

/** 高さを超える数の項目 */
export const Many = () => (
  <Command
    items={Array.from({ length: 60 }, (_, index) => ({
      label: `項目 ${index + 1}`,
      value: `${index + 1}`,
    }))}
    aria-label="項目"
  />
);
