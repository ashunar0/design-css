import { useState } from "react";
import { Icon, IconButton, Menu, Table } from "@design-css/react";
import { Item } from "../item";

const INVOICES = [
  { id: "INV-1024", client: "株式会社青葉商事", amount: "¥128,000" },
  { id: "INV-1025", client: "みなと印刷株式会社", amount: "¥54,800" },
  {
    id: "INV-1026",
    client: "一般社団法人 全国中小企業デジタル化推進支援機構 関東甲信越支部",
    amount: "¥1,980,000",
  },
];

/** 右クリックと「…」のボタンで、同じ項目を使う */
const Actions = () => (
  <Menu.Content>
    <Menu.Item value="edit">
      <Menu.ItemText>編集</Menu.ItemText>
    </Menu.Item>
    <Menu.Item value="copy">
      <Menu.ItemText>複製</Menu.ItemText>
    </Menu.Item>
    <Menu.Root>
      <Menu.TriggerItem>出力</Menu.TriggerItem>
      <Menu.Content>
        <Menu.Item value="pdf">PDF</Menu.Item>
        <Menu.Item value="csv">CSV</Menu.Item>
      </Menu.Content>
    </Menu.Root>
    <Menu.Separator />
    <Menu.Item value="delete" tone="danger">
      <Menu.ItemText>削除</Menu.ItemText>
    </Menu.Item>
  </Menu.Content>
);

export function ContextMenuSection() {
  const [last, setLast] = useState("");
  return (
    <section id="context-menu">
      <h2>Menu（右クリック）</h2>
      <Item title="表の行">
        <Menu.Root
          onTriggerValueChange={({ value }) => setLast(value ?? "")}
          aria-label="請求書の操作"
        >
          <Table.Root>
            <Table.Header>
              <Table.Row>
                <Table.Head>番号</Table.Head>
                <Table.Head>取引先</Table.Head>
                <Table.Head align="end">金額</Table.Head>
                <Table.Head />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {INVOICES.map(({ id, client, amount }) => (
                <Menu.ContextTrigger key={id} value={id} asChild>
                  <Table.Row selected={id === last}>
                    <Table.Cell>{id}</Table.Cell>
                    <Table.Cell>{client}</Table.Cell>
                    <Table.Cell align="end">{amount}</Table.Cell>
                    <Table.Cell>
                      <Menu.Root>
                        <Menu.Trigger asChild>
                          <IconButton label={`${id} の操作`} size="sm">
                            <Icon>
                              {/* Lucide の Ellipsis */}
                              <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <circle cx="12" cy="12" r="1" />
                                <circle cx="19" cy="12" r="1" />
                                <circle cx="5" cy="12" r="1" />
                              </svg>
                            </Icon>
                          </IconButton>
                        </Menu.Trigger>
                        <Actions />
                      </Menu.Root>
                    </Table.Cell>
                  </Table.Row>
                </Menu.ContextTrigger>
              ))}
            </Table.Body>
          </Table.Root>
          <Actions />
        </Menu.Root>
      </Item>
    </section>
  );
}
