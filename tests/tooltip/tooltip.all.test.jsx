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
