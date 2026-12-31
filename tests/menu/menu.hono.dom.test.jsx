// Hono 版だけの確認。signal をそのまま渡したとき、コンポーネントを描き直さない
import { mount } from "#lib";
import { Menu } from "#ui/menu";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";

test("項目の選択と無効に signal を渡すと、描き直さずに反映する", async () => {
  const [grid, order, locked] = [signal(false), signal("name"), signal(false)];
  const root = mount(() => (
    <Menu.Root>
      <Menu.Trigger>表示</Menu.Trigger>
      <Menu.Content>
        <Menu.CheckboxItem value="grid" checked={grid}>
          <Menu.ItemText>枠線</Menu.ItemText>
        </Menu.CheckboxItem>
        <Menu.RadioItemGroup value={order}>
          <Menu.RadioItem value="name">
            <Menu.ItemText>名前</Menu.ItemText>
          </Menu.RadioItem>
          <Menu.RadioItem value="date">
            <Menu.ItemText>日付</Menu.ItemText>
          </Menu.RadioItem>
        </Menu.RadioItemGroup>
        <Menu.Item value="lock" disabled={locked}>
          <Menu.ItemText>固定</Menu.ItemText>
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  ));
  const names = (selector) => [...root.querySelectorAll(selector)].map((e) => e.textContent);
  const state = () => [names('[aria-checked="true"]'), names('[aria-disabled="true"]')];
  await expect.poll(state).toEqual([["名前"], []]);
  expect(window.renderNames).toContain("CheckboxItem");
  window.renderNames = [];

  grid.value = true;
  order.value = "date";
  locked.value = true;
  await expect.poll(state).toEqual([["枠線", "日付"], ["固定"]]);
  expect(window.renderNames).toEqual([]);
});
