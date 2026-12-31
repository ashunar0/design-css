// Hono 版だけの、入力欄の表示を使う側の値に合わせる処理（packages/hono/src/lib/use-text-value.ts）
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Amount, BothHandlers, controls, Limited } from "./scenes";

const output = () => document.querySelector("output").textContent;
const control = () => document.querySelector("input, textarea");
/** カーソルを 2 文字目のあとに置く */
const place = () => {
  control().focus();
  control().setSelectionRange(2, 2);
};

test.each(Object.keys(controls))("%s の変更を断ると、元の文字に戻る", async (name) => {
  mount(() => <Limited render={controls[name]} />);
  await expect.element(page.getByLabelText(name)).toHaveValue("abcd");
  await userEvent.fill(control(), "abcdefg");
  await expect.poll(() => [output(), control().value]).toEqual(["abcdefg", "abcd"]);
});

test("受け取った変更では、カーソルが動かない", async () => {
  mount(() => <Limited render={controls.Input} />);
  await expect.element(page.getByLabelText("Input")).toHaveValue("abcd");
  place();
  await userEvent.keyboard("X");
  await expect.poll(output).toBe("abXcd");
  expect([control().value, control().selectionStart]).toEqual(["abXcd", 3]);
});

test("数値で持つとき、小数の入力の途中で書き直さない", async () => {
  mount(Amount);
  await page.getByLabelText("金額").click();
  await userEvent.keyboard("{End}.05");
  await expect.poll(() => [output(), control().value]).toEqual(["1.05", "1.05"]);
});

test("onInput と onChange の両方に、入力した文字を渡してから戻す", async () => {
  mount(BothHandlers);
  await page.getByLabelText("両方").click();
  await userEvent.keyboard("{End}d");
  await expect.poll(() => [output(), control().value]).toEqual(["input:abcd change:abcd ", "abc"]);
});
