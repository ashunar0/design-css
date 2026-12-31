// focusFirstInvalid を呼ぶ時期。画面にいつ反映されるかは React で決まるので、React 版だけで確認する
import { mount } from "#lib";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { expect, onTestFinished, test } from "vitest";
import { focusFirstInvalid } from "../../packages/core/src/functions/focus-first-invalid";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const Fields = ({ invalid }) =>
  ["件名", "内容"].map((name) => (
    <input key={name} aria-label={name} aria-invalid={invalid === name} />
  ));

/** エラーを state で持ち、更新した直後に呼ぶ */
const withState = (delay) =>
  function StateForm() {
    const [invalid, setInvalid] = useState("件名");
    return (
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          if (delay) await wait(delay);
          setInvalid("内容");
          focusFirstInvalid(form);
        }}
      >
        <Fields invalid={invalid} />
      </form>
    );
  };
/** いつ反映されるかを決められないので、反映されたあとの useEffect で呼ぶ */
function ActionForm() {
  const form = useRef(null);
  const [state, action] = useActionState(
    async () => {
      await wait(50);
      return { invalid: "内容" };
    },
    { invalid: "件名" },
  );
  useEffect(() => {
    if (state.invalid === "内容") focusFirstInvalid(form.current);
  }, [state]);
  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(() => action());
      }}
    >
      <Fields invalid={state.invalid} />
    </form>
  );
}

/** 100ms のうち 80ms は、ほかの処理でブラウザが止まっている状態にする */
function addLoad() {
  const timer = setInterval(() => {
    const end = performance.now() + 80;
    while (performance.now() < end);
  }, 100);
  onTestFinished(() => clearInterval(timer));
}

test.each([
  ["画面での検証", withState(0)],
  ["サーバーでの検証", withState(50)],
  ["useActionState", ActionForm],
])("負荷が高くても、前回のエラーの欄に移らない（%s）", async (_, Form) => {
  mount(Form);
  await expect.poll(() => document.querySelector("form")).not.toBeNull();
  const form = document.querySelector("form");
  const moves = [];
  form.addEventListener("focusin", ({ target }) => moves.push(target.ariaLabel));
  addLoad();
  form.requestSubmit();
  await expect.poll(() => moves.at(-1), { timeout: 5000 }).toBe("内容");
  expect(moves).toEqual(["内容"]);
});
