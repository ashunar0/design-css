// ブラウザの検証のエラーを、入力のたびに付け直す。
// Firefox では、外すのが遅れると、エラーの吹き出しが残って下のボタンを押せなかった
import "@design-css/styles/styles.css";
import { mount } from "#lib";
import { NumberInput } from "#ui/number-input";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

test("input イベントが入力欄に届いた時点で、エラーを外しておく。正しくなければ、付け直す", async () => {
  mount(() => <NumberInput aria-label="数量" max={10} defaultValue="999" />);
  const field = page.getByRole("textbox", { name: "数量" });
  const message = () => field.element().validationMessage;
  await expect.poll(message).not.toBe("");
  const error = message();
  // Firefox は、ここで見た結果で、エラーの吹き出しを閉じる
  const seen = [];
  field.element().addEventListener("input", () => seen.push(message()));

  await field.fill("99");
  await expect.poll(message).toBe(error);
  await field.fill("9");
  await expect.poll(message).toBe("");
  expect(seen).toEqual(["", ""]);
});

test("使う側が input イベントを途中で止めても、エラーを付け直す", async () => {
  mount(() => <NumberInput aria-label="数量" max={10} defaultValue="99" />);
  const field = page.getByRole("textbox", { name: "数量" });
  const message = () => field.element().validationMessage;
  await expect.poll(message).not.toBe("");
  const error = message();
  field.element().parentElement.addEventListener("input", (event) => event.stopPropagation());
  field.element().dispatchEvent(new Event("input", { bubbles: true }));
  expect(message()).toBe("");
  await expect.poll(message).toBe(error);
});
