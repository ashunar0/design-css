// 重ねて開いた場合に、手前のものだけを閉じる
import "@design-css/styles/combobox.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/popover.css";
import "@design-css/styles/select.css";
import "@design-css/styles/tooltip.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { InDialog, InPopover } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const person = page.getByRole("combobox", { name: "担当者" });
/** 外側の面と、中の一覧や説明が開いているか */
const opened = () => [
  !!document.querySelector("dialog:is([open], :popover-open)"),
  !!document.querySelector(':popover-open:is([popover="manual"], [role="tooltip"])'),
];
const clickOutside = () =>
  page
    .elementLocator(document.documentElement)
    .click({ position: { x: window.innerWidth - 5, y: window.innerHeight - 5 } });

async function openInDialog() {
  mount(InDialog);
  await button("編集").click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  // 開いた直後の背面のクリックは、ダブルクリックとみなして無視する。その間は確認にならない
  const { timeStamp } = new Event("open");
  await expect.poll(() => performance.now() - timeStamp).toBeGreaterThan(600);
}

// ad50b12: 一覧だけでなく、Dialog も閉じた
test("Dialog の中で一覧を開いて背面を押すと、一覧だけを閉じる", async () => {
  await openInDialog();
  await person.click();
  await expect.poll(opened).toEqual([true, true]);
  await clickOutside();
  await expect.poll(opened).toEqual([true, false]);
  await clickOutside();
  await expect.poll(opened).toEqual([false, false]);
});

// 2e12119: 一覧だけでなく、Popover も閉じた
test("Popover の中で一覧を開いて外側を押すと、一覧だけを閉じる", async () => {
  mount(InPopover);
  await button("条件").click();
  // 外側のクリックは、Popover が画面全体に敷く透明な面で受ける。Popover が開くアニメーションの間は、
  // transform のために面が Popover の大きさになり、外側を押すと両方閉じる。人の操作より短いので、終わるまで待つ
  await expect.poll(opened).toEqual([true, false]);
  await expect.poll(() => document.querySelector("dialog").getAnimations()).toEqual([]);
  await person.fill("佐");
  await expect.poll(opened).toEqual([true, true]);
  await clickOutside();
  await expect.poll(opened).toEqual([true, false]);
  await clickOutside();
  await expect.poll(opened).toEqual([false, false]);
});

test("Popover の中の Combobox で Esc を押すと、一覧、Popover の順に閉じる", async () => {
  mount(InPopover);
  await button("条件").click();
  await person.fill("佐");
  await expect.poll(opened).toEqual([true, true]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual([true, false]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual([false, false]);
});

test("Dialog の中で Tooltip を表示して Esc を押すと、どちらも閉じる", async () => {
  await openInDialog();
  await button("再計算").hover();
  await expect.poll(opened).toEqual([true, true]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual([false, false]);
});
