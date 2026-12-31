// Checkbox の表示を、使う側の値に合わせる処理
import "@design-css/styles/checkbox.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Action, Both, Locked, Mixed, Refused, SelectAll } from "./scenes";

const box = (name) => page.getByRole("checkbox", { name });
const button = (name) => page.getByRole("button", { name });
const checked = (...names) => names.map((name) => box(name).element().checked);
const output = () => document.querySelector("output").textContent;

test("変更を断ると、何度押しても元の表示に戻る", async () => {
  mount(Refused);
  for (const [name, count] of [
    ["オン", "1"],
    ["オフ", "2"],
    ["オン", "3"],
  ]) {
    await box(name).click();
    await expect.poll(() => [output(), ...checked("オン", "オフ")]).toEqual([count, true, false]);
  }
});

test("読み取り専用では変わらず、解除すると 1 回目の操作で変わる", async () => {
  mount(Locked);
  await box("固定").click();
  await userEvent.keyboard(" ");
  expect([output(), ...checked("固定")]).toEqual(["0", false]);
  await button("変更を許可").click();
  await expect.element(box("固定")).not.toHaveAttribute("aria-readonly");
  await box("固定").click();
  await expect.poll(() => [output(), ...checked("固定")]).toEqual(["1", true]);
});

test("一部選択を表示し、押しても、使う側の値と同じ表示になる", async () => {
  mount(() => (
    <div>
      <SelectAll />
      <Mixed />
    </div>
  ));
  const state = (name) => () => [box(name).element().checked, box(name).element().indeterminate];
  await expect.poll(state("すべて選択")).toEqual([false, true]);
  await box("すべて選択").click();
  await expect.poll(state("すべて選択")).toEqual([true, false]);
  await box("見積書").click();
  await expect.poll(state("すべて選択")).toEqual([false, true]);
  await box("一部選択").click();
  await expect.poll(state("一部選択")).toEqual([false, true]);
});

test("リセットすると、任せた項目は最初の状態に戻り、使う側が持つ項目は値のまま", async () => {
  mount(Both);
  const state = () => [
    ...checked("任せる", "使う側が持つ"),
    document.querySelector('[data-testid="agreed"]').textContent,
  ];
  await box("任せる").click();
  await box("使う側が持つ").click();
  await expect.poll(state).toEqual([false, true, "true"]);

  const form = document.querySelector("form");
  form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
  await button("リセット").click();
  expect(state()).toEqual([false, true, "true"]);

  await button("リセット").click();
  await expect.poll(state).toEqual([true, true, "true"]);
  await box("使う側が持つ").click();
  await expect.poll(state).toEqual([true, false, "false"]);
});

// daca17d: React が送信のあとにフォームをリセットし、値はオンのまま、表示だけがオフになった
test("form action の送信が終わっても、使う側の値と同じ表示になる", async () => {
  mount(Action);
  await box("使う側が持つ").click();
  for (const count of ["1", "2"]) {
    await button("送信").click();
    await expect.poll(() => [output(), ...checked("使う側が持つ")]).toEqual([count, true]);
  }
  await box("使う側が持つ").click();
  await expect.poll(() => checked("使う側が持つ")).toEqual([false]);
});
