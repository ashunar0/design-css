/** @jsxImportSource hono/jsx */
import type { ReadonlySignal } from "hono/jsx/signal";
import { Combobox, Select, createListCollection, useComboboxCollection } from "@design-css/hono";
import { clients, statuses, type Status } from "../invoices/data";

const statusCollection = createListCollection({ items: statuses });

export function StatusSelect({
  value,
  onChange,
}: {
  value: ReadonlySignal<Status[]>;
  onChange: (value: Status[]) => void;
}) {
  return (
    <Select.Root
      collection={statusCollection}
      multiple
      value={value}
      onValueChange={(details) => onChange(details.value as Status[])}
    >
      <Select.Label>ステータス</Select.Label>
      <Select.Control>
        <Select.Trigger>
          <Select.ValueText placeholder="すべて" />
          <Select.Indicator />
        </Select.Trigger>
      </Select.Control>
      <Select.Content>
        {statuses.map((item) => (
          <Select.Item key={item.value} item={item}>
            <Select.ItemText>{item.label}</Select.ItemText>
            <Select.ItemIndicator />
          </Select.Item>
        ))}
      </Select.Content>
    </Select.Root>
  );
}

/** 一覧の絞り込み。複数選択なので、組み立てる書き方を使う */
export function ClientCombobox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ReadonlySignal<string[]>;
  onChange: (value: string[]) => void;
}) {
  const list = useComboboxCollection({ items: clients, keywords: (client) => client.kana });
  return (
    <Combobox.Root
      {...list}
      multiple
      value={value}
      onValueChange={(details) => onChange(details.value)}
    >
      <Combobox.Label>{label}</Combobox.Label>
      <Combobox.Control>
        <Combobox.Input placeholder="取引先を検索" />
        <Combobox.Trigger />
      </Combobox.Control>
      <Combobox.Content>
        {list.collection.items.map((client) => (
          <Combobox.Item key={client.value} item={client}>
            <Combobox.ItemText>{client.label}</Combobox.ItemText>
            <Combobox.ItemIndicator />
          </Combobox.Item>
        ))}
        <Combobox.Empty />
      </Combobox.Content>
    </Combobox.Root>
  );
}
