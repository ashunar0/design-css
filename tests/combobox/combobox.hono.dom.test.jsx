// Hono 版だけの確認。signal をそのまま渡したとき、コンポーネントを描き直さない
import { mount } from "#lib";
import { Combobox } from "#ui/combobox";
import { createListCollection } from "#ui/select";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";

const collection = createListCollection({
  items: [
    { label: "佐藤", value: "sato" },
    { label: "鈴木", value: "suzuki" },
  ],
});

test("値に signal を渡すと、描き直さずに、入力欄の文字と選択中の候補に反映する", async () => {
  const person = signal(["sato"]);
  const root = mount(() => (
    <Combobox.Root collection={collection} value={person}>
      <Combobox.Control>
        <Combobox.Input aria-label="氏名" />
      </Combobox.Control>
      <Combobox.Content>
        {collection.items.map((item) => (
          <Combobox.Item key={item.value} item={item}>
            <Combobox.ItemText>{item.label}</Combobox.ItemText>
          </Combobox.Item>
        ))}
      </Combobox.Content>
    </Combobox.Root>
  ));
  const state = () => [
    root.querySelector("input")?.value,
    root.querySelector('[role="option"][data-state="checked"]')?.textContent,
  ];
  await expect.poll(state).toEqual(["佐藤", "佐藤"]);
  expect(window.renderNames).toContain("Item");
  window.renderNames = [];

  person.value = ["suzuki"];
  await expect.poll(state).toEqual(["鈴木", "鈴木"]);
  expect(window.renderNames).toEqual([]);
});
