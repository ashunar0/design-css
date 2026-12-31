// Hono 版だけの確認。signal をそのまま渡したとき、コンポーネントを描き直さない
import { mount } from "#lib";
import { Select } from "#ui/select";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";

test("値と無効に signal を渡すと、描き直さずに反映する", async () => {
  const [fruit, disabled] = [signal("りんご"), signal(false)];
  const root = mount(() => (
    <Select
      aria-label="果物"
      name="fruit"
      items={["りんご", "みかん"]}
      value={fruit}
      disabled={disabled}
      placeholder="未選択"
    />
  ));
  const state = () => {
    const trigger = root.querySelector('[role="combobox"]');
    return [trigger?.textContent, trigger?.disabled, root.querySelector("select")?.value];
  };
  await expect.poll(state).toEqual(["りんご", false, "りんご"]);
  expect(window.renderNames).toContain("StandardSelect");
  window.renderNames = [];

  fruit.value = "みかん";
  await expect.poll(state).toEqual(["みかん", false, "みかん"]);
  disabled.value = true;
  await expect.poll(() => state()[1]).toBe(true);
  disabled.value = false;
  fruit.value = null;
  await expect.poll(state).toEqual(["未選択", false, ""]);
  expect(window.renderNames).toEqual([]);
});
