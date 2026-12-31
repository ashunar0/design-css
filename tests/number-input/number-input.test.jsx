// NumberInput の、自分たちで書いた動き。React 版と Hono 版に、同じ内容をそれぞれ確認する
import "@design-css/styles/number-input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { compose, confirm, pressLikeSafari } from "../lib/composition.js";
import { Action, Controlled, Form, Limited, Refused, WithoutValidation } from "./scenes";

const field = page.getByRole("textbox");
const button = (name) => page.getByRole("button", { name });
const leave = () => field.element().blur();
/** 表示、使う側の値、エラーの文 */
const state = () => [
  field.element().value,
  document.querySelector("output").textContent,
  field.element().validationMessage,
];
const sent = () => page.getByRole("status").element().textContent.split(" / ");
const unread = "数字を入力してください。";

test("条件に合わない値は、ブラウザの検証でエラーにする。上限を変えると、エラーの文も変わる", async () => {
  mount(Limited);
  await field.fill("150");
  const message = () => field.element().validationMessage;
  await expect.poll(message).toBe("100 以下の数字を入力してください。");
  await button("上限を変える").click();
  await expect.poll(message).toBe("");
  await field.fill("201");
  await expect.poll(message).toBe("200 以下の数字を入力してください。");
});

test("単位を押すと、入力欄にフォーカスが移る", async () => {
  mount(Controlled);
  await page.getByText("円").click();
  await expect.element(field).toHaveFocus();
});

test("途中の桁を足している間は、表示を書き換えずに値を渡す", async () => {
  mount(Controlled);
  await field.click();
  field.element().setSelectionRange(3, 3);
  await userEvent.keyboard("5");
  await expect.poll(state).toEqual(["1805,000", "1805000", ""]);
  expect(field.element().selectionStart).toBe(4);
  await userEvent.keyboard("{Enter}");
  await expect.poll(state).toEqual(["1,805,000", "1805000", ""]);
});

test("読めない間は値を渡さずエラーにし、欄を離れると元の値に戻す。すべて消すと未入力にする", async () => {
  mount(Controlled);
  await field.fill("190000");
  await field.fill("190000x");
  await expect.poll(state).toEqual(["190000x", "190000", unread]);
  leave();
  await expect.poll(state).toEqual(["180,000", "180000", ""]);
  await field.fill("");
  await expect.poll(state).toEqual(["", "", ""]);
  await field.fill("  ");
  leave();
  await expect.poll(state).toEqual(["", "", ""]);
});

// Safari は、変換を確定する Enter を isComposing が false、keyCode が 229 で送る。入力の途中の文字が元の値に戻っていた
test("Safari で変換を確定する Enter では、入力を終えない", async () => {
  mount(Controlled);
  await field.fill("せん");
  pressLikeSafari(field.element());
  await userEvent.keyboard("x");
  await expect.poll(state).toEqual(["せんx", "180000", unread]);
  await userEvent.keyboard("{Enter}");
  await expect.poll(state).toEqual(["180,000", "180000", ""]);
});

test("日本語の変換中は値を渡さず、確定すると渡す", async () => {
  mount(Controlled);
  await field.fill("");
  await compose("１２");
  await expect.poll(state).toEqual(["１２", "", unread]);
  await compose("１２３");
  await expect.poll(state).toEqual(["１２３", "", unread]);
  await confirm("１２３");
  await expect.poll(state).toEqual(["１２３", "123", ""]);
  leave();
  await expect.poll(state).toEqual(["123", "123", ""]);
});

test("使う側が別の値にすると、入力の途中の文字を消し、フォーカスは残す", async () => {
  mount(Controlled);
  await field.fill("20x");
  await expect.poll(state).toEqual(["20x", "180000", unread]);
  await button("別の値にする").click();
  await expect.poll(state).toEqual(["50,000", "50000", ""]);
  await expect.element(field).toHaveFocus();
  await field.fill("y");
  leave();
  await expect.poll(state).toEqual(["50,000", "50000", ""]);
});

test("変更を断ると、欄を離れたときに元の値に戻る", async () => {
  mount(Refused);
  for (const calls of ["1", "2"]) {
    await field.fill("7000");
    await expect.poll(state).toEqual(["7000", calls, ""]);
    leave();
    await expect.poll(state).toEqual(["500", calls, ""]);
  }
});

test("読めない間と、必須で未入力のときは送信しない", async () => {
  mount(Form);
  await field.fill("2,000");
  await userEvent.keyboard("{F2}");
  await expect.poll(sent).toEqual(["amount=2000"]);
  await field.fill("3000x");
  await expect.poll(() => field.element().validationMessage).toBe(unread);
  await userEvent.keyboard("{F2}");
  // Enter では、元の値に戻すだけで、送信しない
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveValue("1,280,000");
  await field.fill("");
  await userEvent.keyboard("{Enter}");
  expect(field.element().validity.valueMissing).toBe(true);
  await field.fill("4000");
  await userEvent.keyboard("{F2}");
  await expect.poll(sent).toEqual(["amount=2000", "amount=4000"]);
});

test("リセットで最初の値に戻る", async () => {
  mount(Form);
  await field.fill("2000");
  await field.fill("77x");
  await button("リセット").click();
  await expect.element(field).toHaveValue("1,280,000");
  await button("送信").click();
  await expect.poll(sent).toEqual(["amount=1280000"]);
});

test("form action で送信したあとも、入力した値が残る", async () => {
  mount(Action);
  await field.fill("2000");
  for (const all of [["amount=2000"], ["amount=2000", "amount=2000"]]) {
    await button("送信").click();
    await expect.poll(sent).toEqual(all);
    await expect.element(field).toHaveValue("2,000");
  }
});

test("noValidate では、最後に読めた値を送信する。欄を離れると、元の値に戻してから送信する", async () => {
  mount(WithoutValidation);
  await field.fill("50");
  await field.fill("50x");
  await userEvent.keyboard("{F2}");
  await expect.poll(sent).toEqual(["amount=50"]);
  await button("送信").click();
  await expect.poll(sent).toEqual(["amount=50", "amount=1280000"]);
  await expect.element(field).toHaveValue("1,280,000");
});
