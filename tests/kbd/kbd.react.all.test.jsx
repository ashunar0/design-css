// Kbd の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/button.css";
import "@design-css/styles/kbd.css";
import "@design-css/styles/menu.css";
import "@design-css/styles/tooltip.css";
import { mount } from "#lib";
import { Button } from "#ui/button";
import { Kbd } from "#ui/kbd";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { InMenu, InTooltip } from "./scenes";

test.each([12, 14, 16, 20])("%dpx の文の中に置いても、行の高さが変わらない", async (size) => {
  const style = { fontSize: `${size}px`, lineHeight: 1.5, margin: 0 };
  const root = mount(() => (
    <div>
      <p style={style}>押す</p>
      <p style={style}>
        <Kbd>K</Kbd> を押す
      </p>
    </div>
  ));
  await expect.poll(() => root.querySelectorAll("p").length).toBe(2);
  const [plain, withKey] = root.querySelectorAll("p");
  expect(withKey.getBoundingClientRect().height).toBe(plain.getBoundingClientRect().height);
});

test("Button に置いても、高さが変わらない", async () => {
  const root = mount(() => (
    <div style={{ display: "flex", alignItems: "start" }}>
      {["xs", "sm", "md"].flatMap((size) => [
        <Button key={size} size={size}>
          検索
        </Button>,
        <Button key={`${size}-key`} size={size}>
          検索 <Kbd>K</Kbd>
        </Button>,
      ])}
    </div>
  ));
  await expect.poll(() => root.querySelectorAll("button").length).toBe(6);
  const heights = [...root.querySelectorAll("button")].map((e) => e.offsetHeight);
  for (const index of [0, 2, 4]) expect(heights[index + 1]).toBe(heights[index]);
});

test("Menu の項目の高さは変わらず、キーは右端に続けて並ぶ", async () => {
  mount(InMenu);
  await page.getByRole("button", { name: "編集" }).click();
  const item = (name) => page.getByRole("menuitem", { name, exact: false });
  await expect.element(item("元に戻す")).toBeVisible();
  const plain = item("名前を変更").element();
  const undo = item("元に戻す").element();
  expect(undo.offsetHeight).toBe(plain.offsetHeight);
  const [first, last] = [...undo.querySelectorAll("kbd")].map((e) => e.getBoundingClientRect());
  const { paddingRight, columnGap } = getComputedStyle(undo);
  const end = undo.getBoundingClientRect().right - Number.parseFloat(paddingRight);
  expect(last.right).toBeCloseTo(end, 0);
  expect(last.left - first.right).toBeCloseTo(Number.parseFloat(columnGap) || 0, 0);
});

test("Tooltip の高さが変わらず、スクロールしない。背景と違う色で表示する", async () => {
  const root = mount(InTooltip);
  const open = async (label) => {
    const trigger = page.getByRole("button", { name: label });
    await expect.element(trigger).toBeVisible();
    trigger.element().focus();
    const shown = () => trigger.element().parentElement.querySelectorAll(":popover-open");
    await expect.poll(() => shown().length).toBe(1);
    return shown()[0];
  };
  await userEvent.keyboard("{Tab}");
  const plain = (await open("標準")).offsetHeight;
  const withKey = await open("キー付き");
  await expect.poll(() => withKey.textContent).toContain("K");
  expect(withKey.offsetHeight).toBe(plain);
  expect(withKey.scrollHeight).toBe(withKey.clientHeight);
  expect(getComputedStyle(withKey.querySelector("kbd")).backgroundColor).not.toBe(
    getComputedStyle(withKey).backgroundColor,
  );
  expect(root.querySelectorAll(":popover-open").length).toBe(1);
});
