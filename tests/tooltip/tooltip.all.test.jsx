// Safari の :focus-visible は、ほかのブラウザと違う。Tooltip は、最後の操作がキーボードかどうかを自分で覚える
import "@design-css/styles/tooltip.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, server, userEvent } from "vitest/browser";
import { Basic } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const shown = () => document.querySelectorAll('[role="tooltip"]:popover-open').length;
// Mac の Safari は、標準では Tab でボタンに移らない
const tab = server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}";

test("キーボードで移ると表示し、マウスで押したあとのフォーカスでは表示しない", async () => {
  mount(Basic);
  button("前のボタン").element().focus();
  await userEvent.keyboard(tab);
  await expect.element(button("再計算")).toHaveFocus();
  await expect.poll(shown).toBe(1);

  await page.getByRole("main").click({ position: { x: 600, y: 600 } });
  await expect.poll(shown).toBe(0);
  button("再計算").element().focus();
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  expect(shown()).toBe(0);
});

// Tab で移ってページがスクロールすると、動かしていないマウスの下に、別のボタンが来ることがある
test("キーボードで表示している間は、マウスの下に別のボタンが来ても切り替えず、マウスを動かすと切り替える", async () => {
  mount(Basic);
  const texts = () =>
    [...document.querySelectorAll('[role="tooltip"]:popover-open')].map((e) => e.textContent);
  const main = page.getByRole("main").element();
  await button("削除").hover();
  await expect.poll(texts).toEqual(["削除"]);
  main.style.translate = "0 200px";
  await expect.poll(texts).toEqual([]);

  button("前のボタン").element().focus();
  await userEvent.keyboard(tab);
  await expect.poll(texts).toEqual(["合計を計算し直します。"]);
  let entered = false;
  button("削除")
    .element()
    .addEventListener("pointerover", () => (entered = true), { once: true });
  main.style.translate = "";
  await expect.poll(() => entered).toBe(true);
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(texts()).toEqual(["合計を計算し直します。"]);

  await button("削除").hover({ position: { x: 3, y: 3 } });
  await expect.poll(texts).toEqual(["削除"]);
});

// 直前に動いた位置から離れた場所に、1 回で移ることがある（すばやく動かしたときや、テストの操作）
test("キーを押したあとでも、マウスを別の位置から動かして乗せれば表示する", async () => {
  mount(Basic);
  await button("削除").hover();
  await expect.poll(shown).toBe(1);
  await userEvent.keyboard("{Escape}");
  await expect.poll(shown).toBe(0);
  await button("再計算").hover();
  await expect.poll(shown).toBe(1);
});
