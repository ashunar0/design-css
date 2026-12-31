// サーバーから返るエラーの欄への移動。React 版は check-errors のテストで確認する
import { mount } from "#lib";
import { useRef } from "hono/jsx";
import { computed, signal } from "hono/jsx/signal";
import { focusFirstInvalid } from "@design-css/hono/functions";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

/** サーバーが返すエラー。エラーにする欄の名前 */
let response = [];
const send = () => new Promise((resolve) => setTimeout(() => resolve(response), 50));

function Form() {
  const formRef = useRef(null);
  const errors = signal([]);
  const submit = async () => {
    errors.value = await send();
    focusFirstInvalid(formRef.current);
  };
  // a は属性だけを更新し、b と c は描き直す
  const isInvalid = (name) => String(errors.value.includes(name));
  const isInvalidA = computed(() => isInvalid("a"));
  return (
    <form ref={formRef}>
      <input name="a" aria-invalid={isInvalidA} />
      <input name="b" aria-invalid={isInvalid("b")} />
      {errors.value.includes("c") && <input name="c" aria-invalid="true" />}
      <button type="button" onClick={submit}>
        送信
      </button>
    </form>
  );
}

test("送信するたびに、最初のエラーの欄に移る。直した欄には移らない", async () => {
  const form = mount(Form);
  const moves = [];
  form.addEventListener("focusin", ({ target }) => target.name && moves.push(target.name));
  const invalid = () => [...form.querySelectorAll('[aria-invalid="true"]')].map(({ name }) => name);

  const expected = [];
  for (const errors of [["a", "b"], ["b"], ["c"], ["a"], [], ["b"]]) {
    response = errors;
    await page.getByRole("button", { name: "送信" }).click();
    if (errors.length) expected.push(errors[0]);
    await expect.poll(() => [invalid(), moves]).toEqual([errors, expected]);
  }
});
