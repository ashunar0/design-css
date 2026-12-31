// Hono 版だけの、入力欄の表示を使う側の値に合わせる処理（packages/hono/src/lib/use-text-value.ts）
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { compose, confirm } from "../lib/composition";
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

const send = (Type, type, init) =>
  control().dispatchEvent(new Type(type, { bubbles: true, ...init }));
const notify = (isComposing = true) =>
  send(InputEvent, "input", { inputType: "insertCompositionText", isComposing });
const write = (value) => {
  control().value = value;
  notify();
};
/** ブラウザが送るイベントでは、次のイベントまでの間にマイクロタスクが動く */
const microtasks = async () => {
  for (let count = 0; count < 5; count++) await Promise.resolve();
};

// 確定した文字の input は、Firefox だけ compositionend のあとに届く
test.each(["前", "あと"])(
  "変換が終わるまで書き直さず、確定した文字を受け取る（input が compositionend の%s）",
  async (order) => {
    mount(() => <Limited render={controls.Input} />);
    await expect.element(page.getByLabelText("Input")).toHaveValue("abcd");
    send(CompositionEvent, "compositionstart");
    write("abcdあ");
    await expect.poll(output).toBe("abcdあ");
    // 6 文字は断られるが、変換中なので残す
    write("abcdあい");
    await expect.poll(output).toBe("abcdあい");
    expect(control().value).toBe("abcdあい");
    if (order === "前") write("abcd亜");
    else control().value = "abcd亜";
    send(CompositionEvent, "compositionend");
    await microtasks();
    if (order === "あと") notify(false);
    await expect.poll(output).toBe("abcd亜");
    // 遅れて行う処理が終わっても、確定した文字が残る
    await new Promise((resolve) => setTimeout(resolve));
    expect(control().value).toBe("abcd亜");
  },
);

test("日本語の変換の途中で、断られた文字を消さず、変換が終わると戻す", async () => {
  mount(() => <Limited render={controls.Input} />);
  await page.getByLabelText("Input").click();
  await userEvent.keyboard("{End}");
  await compose("あ");
  await compose("あい");
  await expect.poll(output).toBe("abcdあい");
  expect(control().value).toBe("abcdあい");
  await confirm("愛い");
  await expect.poll(() => [output(), control().value]).toEqual(["abcd愛い", "abcdあ"]);
});
