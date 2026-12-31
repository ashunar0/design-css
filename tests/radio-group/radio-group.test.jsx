// RadioGroup の表示を、使う側の値に合わせる処理と、フォームでの動作
import "@design-css/styles/radio-group.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { Controlled, Locked, Required, Unnamed } from "./scenes";

const group = (name) => page.getByRole("radiogroup", { name });
const item = (name, label) => group(name).getByRole("radio", { name: label });
const button = (name) => page.getByRole("button", { name });
/** グループの中で選択している値 */
const selected = (name) =>
  [...group(name).element().querySelectorAll(":checked")].map((e) => e.value);
const output = () => document.querySelector("output").textContent;

test("変更を断ると元の選択に戻り、null を渡すと選択を解除する", async () => {
  mount(Controlled);
  for (const [label, count] of [
    ["無料", 1],
    ["無料", 2],
    ["月払い", 3],
  ]) {
    await item("断る", label).click();
    await expect.poll(() => [output(), selected("断る")]).toEqual([`yearly ${count}`, ["yearly"]]);
  }
  await button("選択を解除").click();
  await expect.poll(() => [output(), selected("使う側が持つ")]).toEqual(["null 3", []]);
  await item("使う側が持つ", "月払い").click();
  await expect
    .poll(() => [output(), selected("使う側が持つ")])
    .toEqual(["monthly 3", ["monthly"]]);
});

test("読み取り専用は、クリックでも矢印キーでも変わらない", async () => {
  mount(Locked);
  await item("固定", "無料").click();
  expect(selected("固定")).toEqual(["monthly"]);
  item("固定", "月払い").element().focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(selected("固定")).toEqual(["monthly"]);
  await expect.element(item("固定", "月払い")).toHaveFocus();
});

test("必須で未選択なら送信せず、リセットすると最初の選択に戻る", async () => {
  mount(Required);
  await button("送信").click();
  await expect.element(item("必須", "無料")).toHaveFocus();
  expect(sent()).toBe("");
  for (const name of ["必須", "任せる", "使う側が持つ"]) await item(name, "年払い").click();
  await button("送信").click();
  await expect.poll(sent).toBe("required=yearly&own=yearly&plan=yearly");
  await button("リセット").click();
  // 使う側が持つ値は、リセットしても変わらない
  await expect
    .poll(() => ["必須", "任せる", "使う側が持つ"].map(selected))
    .toEqual([[], ["free"], ["yearly"]]);
});

test("name を省略しても、グループごとに 1 つだけ選択できる", async () => {
  mount(Unnamed);
  await item("1 つ目", "無料").click();
  await item("1 つ目", "月払い").click();
  await item("2 つ目", "年払い").click();
  expect(["1 つ目", "2 つ目"].map(selected)).toEqual([["monthly"], ["yearly"]]);
});
