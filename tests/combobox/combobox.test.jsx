// Combobox の値・フォーム・候補の変更と、Dialog との組み合わせ
import "@design-css/styles/combobox.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/field.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { button, clickOutside, openDialogs, values } from "../field/actions";
import { sent } from "../field/form";
import { input, option, options, search, state, type } from "./actions";
import {
  Controlled,
  Custom,
  FixedTags,
  InDialog,
  Labeled,
  Late,
  Multiple,
  people,
  Required,
} from "./scenes";

const output = () => document.querySelector("output").textContent;
const tags = () =>
  [...document.querySelectorAll('[data-scope="tag"][data-part="root"]')].map((e) => e.textContent);

test("× でも、文字をすべて消しても、解除されて null が届く", async () => {
  mount(Controlled);
  await button("選択を解除").click();
  await expect.poll(() => [output(), ...state()]).toEqual(["[null]", "", false]);
  await input().click();
  await option("鈴木").click();
  await expect.poll(() => state()).toEqual(["鈴木", false]);
  await userEvent.clear(input());
  await expect.poll(output).toBe("[null][suzuki][null]");
  await clickOutside();
  await expect.poll(() => state()).toEqual(["", false]);
});

test("候補にない文字は、Enter を押すか欄を離れると、元に戻る", async () => {
  mount(Required);
  await expect.poll(() => state()).toEqual(["佐藤", false]);
  await type("zzz");
  await expect.poll(options).toEqual([]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => state()[1]).toBe(false);
  await type("zzz");
  await userEvent.keyboard("{Escape}{Enter}");
  await expect.poll(() => state()).toEqual(["佐藤", false]);
  expect(sent()).toBe("");
  await type("zzz");
  await userEvent.keyboard("{Escape}");
  await clickOutside();
  await expect.poll(() => state()).toEqual(["佐藤", false]);
});

test("使う側の値を表示し、変更を断ると元の名前に戻る", async () => {
  mount(Controlled);
  await button("伊藤に変更").click();
  await expect.poll(() => state()).toEqual(["伊藤", false]);
  await input("断る").click();
  await option("鈴木").click();
  await expect.poll(() => state("断る")[1]).toBe(false);
  await clickOutside();
  await expect.poll(() => state("断る")).toEqual(["佐藤", false]);
});

test("複数選択では、選択しても開いたまま Tag が増え、すべて送信する", async () => {
  mount(Multiple);
  await expect.poll(tags).toEqual(["佐藤"]);
  await expect.element(input()).not.toHaveAttribute("placeholder");
  await search("すず", "鈴木");
  await userEvent.keyboard("{Enter}");
  await expect
    .poll(() => [tags(), state()])
    .toEqual([
      ["佐藤", "鈴木"],
      ["", true],
    ]);
  expect(options()).toHaveLength(4);
  await userEvent.keyboard("{Escape}");
  // 必須でも、選択していれば、入力欄が空のまま送信できる
  await button("送信").click();
  await expect.poll(sent).toBe("people=sato&people=suzuki");
  await button("選択を解除").click();
  await expect.poll(tags).toEqual([]);
  await expect.element(input()).toHaveAttribute("placeholder", "検索");
  await button("リセット").click();
  await expect.poll(tags).toEqual(["佐藤"]);
});

test("Tag を外すと入力欄に移り、一覧は開かない。無効と読み取り専用では外せない", async () => {
  mount(() => (
    <div>
      <Multiple />
      <FixedTags />
    </div>
  ));
  await expect.poll(tags).toEqual(["佐藤", "佐藤", "佐藤"]);
  const remove = page.getByRole("button", { name: "「佐藤」を外す" });
  expect(remove.elements()).toHaveLength(1);
  await remove.click();
  await expect.poll(tags).toEqual(["佐藤", "佐藤"]);
  await expect.element(input()).toHaveFocus();
  expect(state()).toEqual(["", false]);
});

// be04860: リセットしても、最初の文字に戻らなかった
test("候補にない文字を許可すると、入力した文字を送信し、リセットで最初の文字に戻る", async () => {
  mount(Custom);
  await type("臨時の担当");
  await clickOutside();
  await expect.poll(() => state()).toEqual(["臨時の担当", false]);
  await button("送信").click();
  await expect.poll(sent).toBe("custom=臨時の担当");
  await button("リセット").click();
  await expect.poll(() => state()).toEqual(["山田", false]);
});

// 57986f7: 値が決まったあとで候補が届くと、選択中の名前が表示されなかった
test("候補があとから届くと名前を表示し、候補から消えても残る", async () => {
  mount(Late);
  await expect.poll(() => [...state(), values()]).toEqual(["", false, "person=sato"]);
  await button("受け取る").click();
  await expect.poll(() => [...state(), values()]).toEqual(["佐藤", false, "person=sato"]);
  await button("佐藤を削除").click();
  await expect
    .poll(() => document.querySelectorAll('[role="option"]').length)
    .toBe(people.length - 1);
  expect([...state(), values()]).toEqual(["佐藤", false, "person=sato"]);
});

test("入力の途中で候補が変わっても、入力した文字を残す", async () => {
  mount(Late);
  await button("受け取る").click();
  await expect.poll(() => state()).toEqual(["佐藤", false]);
  await type("とう");
  await expect.poll(options).toEqual(["佐藤", "伊藤"]);
  button("佐藤を削除").element().click();
  await expect.poll(options).toEqual(["伊藤"]);
  expect(state()).toEqual(["とう", true]);
});

test("必須で未選択なら送信せず、リセットすると最初の値に戻る", async () => {
  mount(Required);
  await button("送信").click();
  await expect.element(input("必須")).toHaveFocus();
  expect(sent()).toBe("");
  await search("すず", "鈴木", "必須");
  await userEvent.keyboard("{Enter}");
  await search("たなか", "Tanaka");
  await userEvent.keyboard("{Enter}");
  await expect
    .poll(() => [state(), state("必須")])
    .toEqual([
      ["Tanaka", false],
      ["鈴木", false],
    ]);
  // 選択の Enter では送信しない
  expect(sent()).toBe("");
  await button("送信").click();
  await expect.poll(sent).toBe("own=tanaka&must=suzuki");
  await button("リセット").click();
  await expect
    .poll(() => [state(), state("必須"), values()])
    .toEqual([["佐藤", false], ["", false], "own=sato"]);
});

test("ラベルを押すとフォーカスだけが移る。読み取り専用は開かない", async () => {
  mount(Labeled);
  await page.getByText("担当者").click();
  await expect.element(input("担当者")).toHaveFocus();
  expect(state("担当者")).toEqual(["", false]);
  await input("固定").click();
  await userEvent.keyboard("{ArrowDown}a");
  expect(state("固定")).toEqual(["伊藤", false]);
});

// ad50b12: Dialog の中で一覧を開いて背面を押すと、Dialog まで閉じて入力が消えた
test("Dialog の中では、Esc と背面のクリックで一覧だけが閉じ、はみ出した候補も選択できる", async () => {
  mount(InDialog);
  await button("編集").click();
  for (const close of [() => userEvent.keyboard("{Escape}"), clickOutside]) {
    await input("中").click();
    await expect.poll(() => state("中")[1]).toBe(true);
    await expect.poll(options).toHaveLength(30);
    await close();
    await expect.poll(() => state("中")[1]).toBe(false);
    expect(openDialogs()).toBe(1);
  }
  await input("中").click();
  const isOutside = (item) =>
    item.getBoundingClientRect().top >
    document.querySelector("dialog[open]").getBoundingClientRect().bottom;
  await expect.poll(() => isOutside(option("候補 6").element())).toBe(true);
  await option("候補 6").click();
  await expect.poll(() => [...state("中"), openDialogs()]).toEqual(["候補 6", false, 1]);
});
