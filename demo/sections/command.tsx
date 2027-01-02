import { useState } from "react";
import { Button, Command, Dialog, Icon, Popover } from "@design-css/react";
import { useHotkey } from "@design-css/react/functions";
import { Item } from "../item";

/** Lucide の FilePlus・Receipt・Settings */
const PATHS = {
  add: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4M9 15h6M12 18v-6",
  list: "M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1ZM8 8h8M8 12h8M8 16h5",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
};
const icon = (name: keyof typeof PATHS) => (
  <Icon>
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  </Icon>
);

const ITEMS = [
  {
    label: "経費を申請",
    value: "new",
    kana: "けいひをしんせい",
    group: "操作",
    icon: icon("add"),
    keys: ["⌘", "N"],
  },
  {
    label: "申請を検索",
    value: "find",
    kana: "しんせいをけんさく",
    group: "操作",
    icon: icon("search"),
    keys: ["⌘", "F"],
  },
  {
    label: "月次の締め処理",
    value: "close",
    kana: "げつじのしめしょり",
    group: "操作",
    icon: icon("list"),
    disabled: true,
  },
  {
    label: "申請一覧",
    value: "list",
    kana: "しんせいいちらん",
    group: "ページ",
    icon: icon("list"),
  },
  { label: "取引先", value: "clients", kana: "とりひきさき", group: "ページ", icon: icon("list") },
  {
    label: "一般社団法人 全国中小企業デジタル化推進支援機構 関東甲信越支部への請求書",
    value: "long",
    kana: "せいきゅうしょ",
    group: "最近表示したもの",
    icon: icon("list"),
  },
];

const PLACEHOLDER = "操作やページを検索";

export function CommandSection() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("");
  useHotkey("mod+k", () => setOpen(true));
  return (
    <section id="command">
      <h2>Command</h2>
      <Item title="Dialog の中">
        <div className="row">
          <Button emphasis="outline" onClick={() => setOpen(true)}>
            コマンドを表示
          </Button>
          <span>選択: {last || "なし"}</span>
          <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)} unmountOnExit>
            <Dialog.Content aria-label="コマンド">
              <Command
                items={ITEMS}
                keywords={(item) => item.kana}
                placeholder={PLACEHOLDER}
                onSelect={({ value }) => {
                  setOpen(false);
                  setLast(value);
                }}
              />
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
      <Item title="ページの中">
        <Command
          items={ITEMS}
          keywords={(item) => item.kana}
          placeholder={PLACEHOLDER}
          onSelect={({ value }) => setLast(value)}
        />
      </Item>
      <Item title="該当なし">
        <Command items={ITEMS} defaultInputValue="該当しない文字" aria-label="検索" />
      </Item>
      <Item title="読み込み中">
        <div className="stack">
          <Command items={[]} filter={false} loading placeholder="取引先を検索" />
          <Command items={ITEMS.slice(3, 5)} filter={false} loading placeholder="取引先を検索" />
        </div>
      </Item>
      <Item title="Popover の中">
        <div className="row">
          <Popover.Root positioning={{ placement: "bottom-start" }}>
            <Popover.Trigger asChild>
              <Button emphasis="outline">ページを移動</Button>
            </Popover.Trigger>
            <Popover.Content aria-label="ページを移動">
              <Command.Root>
                <Command.Input placeholder="ページを検索" />
                <Command.List>
                  {ITEMS.slice(3).map(({ label, value }) => (
                    <Command.Item key={value} value={value} asChild>
                      <a href="#command">{label}</a>
                    </Command.Item>
                  ))}
                </Command.List>
                <Command.Empty />
              </Command.Root>
            </Popover.Content>
          </Popover.Root>
        </div>
      </Item>
    </section>
  );
}
