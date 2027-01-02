/** @jsxImportSource hono/jsx */
// packages/react/src/components/command/standard-command.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import type { ComponentProps, ReactNode } from "../../../jsx";
import { containsText } from "@design-css/core/internal";
import { read, useComputed, useControllable, type MaybeSignal } from "../../../lib/state";
import { Kbd } from "../kbd";
import { Command as Parts } from "./command";

export type CommandItem = {
  label: string;
  value: string;
  /** 同じ名前の項目を、見出しを付けてまとめる */
  group?: string;
  /** 名前の前に置くアイコン */
  icon?: ReactNode;
  /** 右端に表示するキー。キーで実行する処理は、useHotkey で別に登録する */
  keys?: readonly string[];
  disabled?: boolean;
};

export type CommandProps<T extends CommandItem = CommandItem> = Omit<
  ComponentProps<typeof Parts.Root>,
  "children"
> & {
  items: MaybeSignal<readonly T[]>;
  /** よみがななど、画面に表示しない文字でも検索できるようにする */
  keywords?: (item: NoInfer<T>) => string;
  /** サーバーで検索する場合は false にし、onInputValueChange を受け取って items を変える */
  filter?: boolean;
  placeholder?: string;
  /** 該当する項目がないときの文 */
  emptyText?: string;
  /** 項目の中身を変える場合に使う */
  children?: (item: NoInfer<T>) => ReactNode;
};

/** 空白で区切った語を、すべて含むか */
const matches = (text: string, query: string) =>
  query
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => containsText(text, word));

/** 同じ group の項目をまとめる。並びは、最初に現れた順 */
function toGroups<T extends CommandItem>(items: readonly T[]) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const name = item.group ?? "";
    const group = groups.get(name);
    if (group) group.push(item);
    else groups.set(name, [item]);
  }
  return [...groups];
}

const Content = ({ item }: { item: CommandItem }) => (
  <>
    {item.icon}
    <Parts.ItemText>{item.label}</Parts.ItemText>
    {item.keys?.map((key) => (
      <Kbd key={key}>{key}</Kbd>
    ))}
  </>
);

/**
 * 標準の形の Command。入力した文字で items を絞り込む。aria-label は、入力欄に渡す。
 * 項目をリンクにする場合や、一覧の前後に別の要素を置く場合は、Command.Root から組み立てる
 */
function StandardCommand<const T extends CommandItem>({
  items,
  keywords,
  filter = true,
  placeholder,
  emptyText,
  children,
  inputValue: inputValueProp,
  defaultInputValue = "",
  onInputValueChange,
  "aria-label": ariaLabel,
  ...props
}: CommandProps<T>) {
  const [inputValue, setInputValue] = useControllable(inputValueProp, defaultInputValue, (next) =>
    onInputValueChange?.({ inputValue: next }),
  );
  const groups = useComputed(() => {
    const query = inputValue();
    const all = read(items);
    if (!filter || !query) return toGroups(all);
    return toGroups(
      all.filter((item) =>
        matches([item.label, item.group, keywords?.(item)].filter(Boolean).join("\n"), query),
      ),
    );
  });
  const renderItem = (item: T) => (
    <Parts.Item key={item.value} value={item.value} disabled={item.disabled}>
      {children ? children(item) : <Content item={item} />}
    </Parts.Item>
  );
  return (
    <Parts.Root
      {...props}
      inputValue={computed(() => inputValue())}
      onInputValueChange={(details) => setInputValue(details.inputValue)}
    >
      <Parts.Input placeholder={placeholder} aria-label={ariaLabel} />
      <Parts.List>
        <Dynamic>{() => groups().map(([name, group]) =>
          name ? (
            <Parts.ItemGroup key={name}>
              <Parts.ItemGroupLabel>{name}</Parts.ItemGroupLabel>
              {group.map(renderItem)}
            </Parts.ItemGroup>
          ) : (
            group.map(renderItem)
          ),
        )}</Dynamic>
      </Parts.List>
      <Parts.Empty>{emptyText}</Parts.Empty>
      <Parts.Loading />
    </Parts.Root>
  );
}

export const Command = /* @__PURE__ */ Object.assign(StandardCommand, Parts);
