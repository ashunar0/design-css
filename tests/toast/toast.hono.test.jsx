import "@design-css/styles/toast.css";
import { mount } from "#lib";
import { toaster } from "#ui/toast";
import { useState } from "hono/jsx";
import { expect, test } from "vitest";
import { App } from "./scenes";
import { button, show, toast } from "./toast";

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{`回数 ${count}`}</button>;
}

// Zag.js が、渡した要素を中のオブジェクトまで Proxy に包み直し、コンポーネントが状態を持てなかった
test("題名などに渡した要素の中のコンポーネントが、状態を持てる", async () => {
  mount(App);
  toaster.create({
    title: <b>要素の題名</b>,
    description: (
      <span>
        説明
        <Counter />
      </span>
    ),
    action: { label: <i>要素のボタン</i> },
    duration: Infinity,
  });
  await expect.element(button("回数 0")).toBeVisible();
  // マウスを乗せると通知を描き直し、状態を持てるようになってしまうので、乗せずに押す
  button("回数 0").element().click();
  await expect.element(button("回数 1")).toBeVisible();
  button("回数 1").element().click();
  // 通知が増えて描き直しても、状態が残る
  await show("次の通知");
  await expect.element(button("回数 2")).toBeVisible();
  await button("要素のボタン").click();
  await expect.element(toast("要素の題名")).not.toBeInTheDocument();
});
