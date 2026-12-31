// 一覧から描いて key を付けたときの、React の警告。警告は、サーバーで描いても出る
import { toHtml } from "#server";
import { Combobox } from "#ui/combobox";
import { Menu } from "#ui/menu";
import { Select, createListCollection } from "#ui/select";
import { expect, onTestFinished, test, vi } from "vitest";

const names = ["佐藤", "鈴木"];
const collection = createListCollection({ items: names });
const inMenu = (children) => (
  <Menu.Root>
    <Menu.Content>{children}</Menu.Content>
  </Menu.Root>
);

// 9cc7d5b: 「key を含む props を展開している」と警告された。同じ警告は 1 回だけなので、失敗するのは最初の 1 件になる
test.each([
  ["Menu.Item", () => inMenu(names.map((name) => <Menu.Item key={name} value={name} />))],
  [
    "Menu.CheckboxItem",
    () => inMenu(names.map((name) => <Menu.CheckboxItem key={name} value={name} checked />)),
  ],
  [
    "Menu.RadioItem",
    () =>
      inMenu(
        <Menu.RadioItemGroup value="佐藤">
          {names.map((name) => (
            <Menu.RadioItem key={name} value={name} />
          ))}
        </Menu.RadioItemGroup>,
      ),
  ],
  [
    "Select",
    () =>
      names.map((name) => (
        <Select.Root key={name} collection={collection}>
          <Select.Trigger />
        </Select.Root>
      )),
  ],
  [
    "Combobox",
    () =>
      names.map((name) => (
        <Combobox.Root key={name} collection={collection}>
          <Combobox.Input />
        </Combobox.Root>
      )),
  ],
])("%s に key を付けても、警告が出ない", (_, Scene) => {
  const error = vi.spyOn(console, "error").mockReturnValue();
  onTestFinished(() => error.mockRestore());
  expect(toHtml(Scene)).toContain("data-scope");
  expect(error.mock.calls).toEqual([]);
});
