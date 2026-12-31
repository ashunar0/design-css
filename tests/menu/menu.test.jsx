// Menu の細かい条件
import "@design-css/styles/menu.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { watchFirstPlace } from "../list-position/first-place";
import { Nested, Options } from "./scenes";

const item = (name) => page.getByText(name, { exact: true });
const checked = () =>
  [...document.querySelectorAll('[aria-checked="true"]')].map((e) => e.textContent);

test("チェックの項目は切り替わり、ラジオの項目は 1 つだけ選択される", async () => {
  mount(Options);
  await page.getByRole("button", { name: "表示" }).click();
  await expect.poll(checked).toEqual(["名前順"]);
  await item("枠線").click();
  await item("日付順").click();
  await expect.poll(checked).toEqual(["枠線", "日付順"]);
  await item("枠線").click();
  await expect.poll(checked).toEqual(["日付順"]);
});

test("開いたまま続けて選択すると、そのたびに最新の処理を呼ぶ。無効な項目は動かない", async () => {
  mount(Options);
  const count = page.getByRole("status");
  await page.getByRole("button", { name: "表示" }).click();
  await item("拡大").click();
  await expect.element(count).toHaveTextContent("1");
  await item("元に戻す").click({ force: true });
  await item("拡大").click();
  await expect.element(count).toHaveTextContent("2");
});

// 5b46453: 位置が決まるまで親と同じ場所に表示し、マウスの下の項目が反応した
test("入れ子の Menu は、位置が決まるまで画面の外にある", async () => {
  mount(Nested);
  const places = watchFirstPlace();
  await page.getByRole("button", { name: "操作" }).click();
  await expect.element(page.getByRole("menu")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}");
  await expect.element(item("メール")).toBeInViewport();
  expect(places).toEqual(["画面の外", "画面の外"]);
});
