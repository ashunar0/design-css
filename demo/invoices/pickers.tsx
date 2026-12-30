import { Combobox, Select, createListCollection, useComboboxCollection } from "@design-css/react";
import { clients, statuses, type Status } from "./data";

const statusCollection = createListCollection({ items: statuses });

export function StatusSelect({
  value,
  onChange,
}: {
  value: Status[];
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
  ...props
}: Omit<
  Parameters<typeof Combobox.Root<(typeof clients)[number]>>[0],
  "collection" | "children"
> & { label: string }) {
  const list = useComboboxCollection({ items: clients, keywords: (client) => client.kana });
  return (
    <Combobox.Root {...list} {...props}>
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
