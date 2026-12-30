import { useState } from "react";
import {
  Button,
  Combobox,
  Dialog,
  Field,
  Input,
  Menu,
  Popover,
  Select,
  Textarea,
  createListCollection,
  useComboboxCollection,
} from "@design-css/react";
import { Item } from "../item";

const roles = [
  { label: "管理者", value: "admin" },
  { label: "編集者", value: "editor" },
  { label: "閲覧者", value: "viewer" },
];
const roleCollection = createListCollection({ items: roles });

function RoleSelect() {
  return (
    <Field.Root>
      <Field.Label>権限</Field.Label>
      <Select.Root collection={roleCollection}>
        <Select.Control>
          <Select.Trigger>
            <Select.ValueText placeholder="権限を選択" />
            <Select.Indicator />
          </Select.Trigger>
        </Select.Control>
        <Select.Content>
          {roles.map((item) => (
            <Select.Item key={item.value} item={item}>
              <Select.ItemText>{item.label}</Select.ItemText>
              <Select.ItemIndicator />
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    </Field.Root>
  );
}

function RoleCombobox({ multiple }: { multiple?: boolean }) {
  const candidates = useComboboxCollection({ items: roles });
  const label = multiple ? "権限（複数）" : "権限（検索）";
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <Combobox.Root {...candidates} multiple={multiple} name={multiple ? "roles" : "role"}>
        <Combobox.Control>
          <Combobox.Input tags={multiple} />
          <Combobox.Trigger />
        </Combobox.Control>
        <Combobox.Content>
          <Combobox.Empty />
          {candidates.collection.items.map((item) => (
            <Combobox.Item key={item.value} item={item}>
              <Combobox.ItemText>{item.label}</Combobox.ItemText>
              <Combobox.ItemIndicator />
            </Combobox.Item>
          ))}
        </Combobox.Content>
      </Combobox.Root>
    </Field.Root>
  );
}

/** キーの長押しやダブルクリックで、2 回以上実行されないことを確かめる */
export function PressSection() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const count = (name: string) => () =>
    setCounts((all) => ({ ...all, [name]: (all[name] ?? 0) + 1 }));
  return (
    <section id="press">
      <h2>長押しとダブルクリック</h2>
      <Item title="Button">
        <div className="row">
          <Button onClick={count("計算")}>計算する</Button>
          <Button asChild emphasis="outline">
            <a
              href="#press"
              onClick={(event) => {
                event.preventDefault();
                count("リンク")();
              }}
            >
              リンクの形のボタン
            </a>
          </Button>
        </div>
      </Item>
      <Item title="フォーム">
        <form
          style={{ display: "grid", gap: "1rem" }}
          onSubmit={(event) => {
            event.preventDefault();
            count("送信")();
          }}
        >
          <RoleCombobox />
          <RoleCombobox multiple />
          <RoleSelect />
          <Textarea aria-label="長押しの備考" />
          <Button type="submit" style={{ justifySelf: "start" }}>
            長押しで送信
          </Button>
        </form>
      </Item>
      <Item title="Dialog・Popover・Menu">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">実行の確認</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              {/* 基盤の Button ではない、素の button を先頭に置く */}
              <button type="button" onClick={count("素のボタン")}>
                素のボタンで実行する
              </button>
              <Dialog.Title>実行しますか？</Dialog.Title>
              <Dialog.Footer>
                <Dialog.CloseTrigger>閉じて戻る</Dialog.CloseTrigger>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">名前の入力</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>名前を入力</Dialog.Title>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  count("Dialog の送信")();
                }}
              >
                <Input aria-label="長押しの名前" />
              </form>
            </Dialog.Content>
          </Dialog.Root>
          <Popover.Root>
            <Popover.Trigger asChild>
              <Button emphasis="outline">条件の表示</Button>
            </Popover.Trigger>
            <Popover.Content aria-label="条件">
              <Button onClick={count("Popover")}>条件を適用する</Button>
            </Popover.Content>
          </Popover.Root>
          <Menu.Root onSelect={count("Menu")}>
            <Menu.Trigger asChild>
              <Button emphasis="outline">操作の一覧</Button>
            </Menu.Trigger>
            <Menu.Content>
              <Menu.Item value="copy">複製する</Menu.Item>
              <Menu.Item value="delete" tone="danger">
                削除する
              </Menu.Item>
            </Menu.Content>
          </Menu.Root>
        </div>
      </Item>
      <output data-testid="press-counts">{JSON.stringify(counts)}</output>
    </section>
  );
}
