// Tabs の値と、並びの向き、増減
import "@design-css/styles/tabs.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { on, state, tab } from "./helpers";
import { Changing, Controlled, Refused, Sample, Vertical } from "./scenes";

/** Tab で止まるタブ */
const stops = () =>
  [...document.querySelectorAll('[role="tab"]')]
    .filter((e) => e.tabIndex === 0)
    .map((e) => e.textContent);

test("使う側が値を持てて、変更を断ることもできる", async () => {
  mount(Controlled);
  await tab("請求書").click();
  await expect.element(page.getByRole("status")).toHaveTextContent("invoice");
  await page.getByRole("button", { name: "メモに移動" }).click();
  await expect.poll(state).toEqual(on("メモ"));

  document.body.replaceChildren();
  mount(Refused);
  await tab("メモ").click();
  await expect.element(tab("メモ")).toHaveFocus();
  expect(state()).toEqual(on("基本情報"));
});

test("縦の並びでは ↑↓ で移り、手動の選択では Enter を押すまで選択しない", async () => {
  mount(Vertical);
  (await tab("基本情報").findElement()).focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(tab("請求書")).toHaveFocus();
  // Alt と矢印キーは、ブラウザの「戻る」などに使う
  for (const keys of ["{ArrowRight}", "{Alt>}{ArrowDown}{/Alt}"]) {
    await userEvent.keyboard(keys);
    await expect.element(tab("請求書")).toHaveFocus();
  }
  expect(state()).toEqual(on("基本情報"));
  await userEvent.keyboard("{Enter}");
  await expect.poll(state).toEqual(on("請求書"));
});

test("選択中のタブが無効になっても、消えても、選択がなくても、Tab で止まるタブが 1 つある", async () => {
  mount(Changing);
  await tab("選べないタブ").click();
  expect([state()[0], stops()]).toEqual(["消えるタブ", ["消えるタブ"]]);
  for (const name of ["無効にする", "消す"]) {
    await page.getByRole("button", { name }).click();
    await expect.poll(stops).toEqual(["選べないタブ"]);
  }

  document.body.replaceChildren();
  mount(() => <Sample label="選択なし" />);
  await expect.poll(stops).toEqual(["基本情報"]);
  await tab("メモ").click();
  await expect.poll(state).toEqual(on("メモ"));
});
