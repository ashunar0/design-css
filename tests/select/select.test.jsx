// Select の値・フォーム・選択肢の増減と、Dialog との組み合わせ
import "@design-css/styles/dialog.css";
import "@design-css/styles/field.css";
import "@design-css/styles/select.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { button, clickOutside, openDialogs, values } from "../field/actions";
import { choose, select, state } from "./actions";
import {
  Action,
  Basic,
  Clearable,
  Controlled,
  InDialog,
  Items,
  Labeled,
  Late,
  Multiple,
  OpensDialog,
} from "./scenes";

const output = () => document.querySelector("output").textContent;

test("使う側の値を表示し、変更を断ると元の表示に戻る", async () => {
  mount(Controlled);
  await choose("使う側が持つ", "みかん");
  await expect
    .poll(() => [output(), state("使う側が持つ")])
    .toEqual(["orange 0", ["みかん", false]]);
  await button("ももに変更").click();
  await expect.poll(() => state("使う側が持つ")).toEqual(["もも", false]);
  for (const count of [1, 2]) {
    await choose("断る", "みかん");
    await expect
      .poll(() => [output(), state("断る")])
      .toEqual([`peach ${count}`, ["りんご", false]]);
  }
});

test("解除すると null が届く。解除できない欄では、リセットで未選択に戻ったことを知らせない", async () => {
  mount(Clearable);
  await button("選択を解除").click();
  await expect
    .poll(() => [output(), state("解除できる")])
    .toEqual(["できる:null", ["未選択", false]]);
  await choose("解除できない", "もも");
  await expect.poll(output).toBe("できる:null できない:peach");
  await button("リセット").click();
  await expect
    .poll(() => [state("解除できる"), state("解除できない")])
    .toEqual([
      ["りんご", false],
      ["未選択", false],
    ]);
  expect(output()).toBe("できる:null できない:peach できる:apple");
});

test("複数選択では、選択しても閉じず、すべて送信する", async () => {
  mount(Multiple);
  await choose("果物", "もも");
  await expect.poll(() => state("果物")).toEqual(["りんご, もも", true]);
  await page.getByRole("option", { name: "みかん" }).click();
  await page.getByRole("option", { name: "りんご" }).click();
  await expect.poll(() => state("果物")).toEqual(["もも, みかん", true]);
  expect(values()).toBe("fruits=orange&fruits=peach");
});

test("リセットすると、表示も送信する値も最初に戻る", async () => {
  mount(Basic);
  await choose("果物", "もも");
  await expect.poll(() => [...state("果物"), values()]).toEqual(["もも", false, "fruit=peach"]);
  await button("リセット").click();
  await expect.poll(() => [...state("果物"), values()]).toEqual(["みかん", false, "fruit=orange"]);
});

// 35027e8: React が送信のあとにフォームをリセットし、選択した値が消えたり、表示と違う値を送信したりした
test("form action の送信が終わっても、選択した値が残る", async () => {
  mount(Action);
  await choose("都市", "大阪");
  for (const count of ["1", "2"]) {
    await button("送信").click();
    await expect.poll(output).toBe(count);
    await expect.poll(() => [...state("都市"), values()]).toEqual(["大阪", false, "city=大阪"]);
  }
});

// 6aa00f6: 選択肢が増減すると、ブラウザが送信用の select で別の項目を選択した
test("選択肢が増減しても、表示と送信する値が同じ", async () => {
  mount(Items);
  for (const name of ["増やす", "減らす", "増やす"]) {
    await button(name).click();
    await expect
      .poll(() => document.querySelectorAll("select option").length)
      .toBe(name === "増やす" ? 4 : 1);
    await expect.poll(() => [...state("増減"), values()]).toEqual(["大阪", false, "city=大阪"]);
  }
  await choose("増減", "札幌");
  await expect.poll(() => [...state("増減"), values()]).toEqual(["札幌", false, "city=札幌"]);
});

test("選択肢があとから届くと最初の値を表示し、空になっても操作できる", async () => {
  mount(Late);
  await expect.poll(() => state("都市")).toEqual(["", false]);
  await button("受け取る").click();
  await expect.poll(() => [...state("都市"), values()]).toEqual(["大阪", false, "city=大阪"]);
  await button("空にする").click();
  await expect.poll(() => document.querySelectorAll('[role="option"]').length).toBe(0);
  await select("都市").click();
  await expect.poll(() => state("都市")[1]).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => state("都市")[1]).toBe(false);
  await button("受け取る").click();
  await choose("都市", "東京");
  await expect.poll(() => [...state("都市"), values()]).toEqual(["東京", false, "city=東京"]);
});

// ad50b12: Dialog の中で一覧を開いて背面を押すと、Dialog まで閉じて入力が消えた
test("Dialog の中では、Esc と背面のクリックで一覧だけが閉じる", async () => {
  mount(InDialog);
  await button("編集").click();
  for (const close of [() => userEvent.keyboard("{Escape}"), clickOutside]) {
    await select("中").click();
    await expect.poll(() => state("中")[1]).toBe(true);
    await expect.element(page.getByRole("listbox")).toHaveFocus();
    await close();
    await expect.poll(() => state("中")[1]).toBe(false);
    expect(openDialogs()).toBe(1);
  }
  await userEvent.keyboard("{Escape}");
  await expect.poll(openDialogs).toBe(0);
});

// 14629a7: 描いた Dialog を閉じて Select に戻ると、React がフォーカスに気づかず、キーに反応しなかった
test("開いている間だけ描く Dialog を閉じて Select に戻っても、キーに反応する", async () => {
  mount(InDialog);
  await expect.element(select("後ろ")).toBeVisible();
  // フォーカスを Select に置いたまま開く
  select("後ろ").element().focus();
  button("編集").element().click();
  await expect.poll(openDialogs).toBe(1);
  await choose("中", "東京");
  await expect.poll(() => state("中")).toEqual(["東京", false]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => document.querySelectorAll("dialog").length).toBe(0);
  await expect.element(select("後ろ")).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => state("後ろ")[1]).toBe(true);
});

// 0a454a2: 選択して開いた Dialog を閉じても、Select にフォーカスが戻らなかった
test("選択して開いた Dialog を閉じると、Select にフォーカスが戻り、キーで開ける", async () => {
  mount(OpensDialog);
  await choose("操作", "編集");
  await expect.element(button("キャンセル")).toHaveFocus();
  await button("キャンセル").click();
  await expect.poll(openDialogs).toBe(0);
  await expect.element(select("操作")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => state("操作")[1]).toBe(true);
});

test("ラベルを押すとフォーカスだけが移る。読み取り専用は開かない", async () => {
  mount(Labeled);
  await page.getByText("配送先").click();
  await expect.element(select("配送先")).toHaveFocus();
  expect(state("配送先")).toEqual(["", false]);
  await select("固定").click();
  await userEvent.keyboard("{ArrowDown}{ArrowRight}");
  expect(state("固定")).toEqual(["大阪", false]);
});
