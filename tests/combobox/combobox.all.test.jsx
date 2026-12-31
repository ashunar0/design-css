// Combobox の基本の操作
import "@design-css/styles/combobox.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, server, userEvent } from "vitest/browser";
import { button } from "../field/actions";
import { input, option, options, search, state } from "./actions";
import { Basic, Person } from "./scenes";

test("よみがなで絞り込み、Enter で選択する", async () => {
  mount(Basic);
  await search("サトウ", "佐藤");
  expect(options()).toEqual(["佐藤"]);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => state()).toEqual(["佐藤", false]);
  await expect.element(input()).toHaveFocus();
});

test("クリックで開いて選択し、Esc で閉じる", async () => {
  mount(Basic);
  await input().click();
  await expect.poll(options).toEqual(["佐藤", "鈴木", "Tanaka", "伊藤"]);
  await option("鈴木").click();
  await expect.poll(() => state()).toEqual(["鈴木", false]);
  await expect.element(input()).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => state()).toEqual(["鈴木", true]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => state()).toEqual(["鈴木", false]);
});

// 5c01acc: Mac の Option+Tab で離れると、候補を選択せず、入力した文字が消えた
test("Tab で、強調している候補を選択して、次の欄に移る", async () => {
  mount(Basic);
  // Mac の Safari は、標準では Option+Tab でボタンに移る
  const tab = server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}";
  await search("すず", "鈴木");
  await userEvent.keyboard(tab);
  await expect.poll(() => state()).toEqual(["鈴木", false]);
  await expect.element(button("次")).toHaveFocus();
});

test("Safari の標準の Tab でも、強調している候補を選択して、次の入力欄に移る", async () => {
  mount(() => (
    <div>
      <Person />
      <input aria-label="備考" />
    </div>
  ));
  await search("すず", "鈴木");
  await userEvent.keyboard("{Tab}");
  await expect.poll(() => state()).toEqual(["鈴木", false]);
  await expect.element(page.getByLabelText("備考")).toHaveFocus();
});
