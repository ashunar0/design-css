// Hono 版だけの確認。サーバーの HTML から動き始める場合と、値を signal で渡す場合
import "@design-css/styles/clipboard.css";
import { mount } from "#lib";
import { Clipboard } from "#ui/clipboard";
import { signal } from "hono/jsx/signal";
import { expect, onTestFinished, test, vi } from "vitest";
import { commands, page } from "vitest/browser";
import { Buttons } from "./scenes";

const spy = () => {
  const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  onTestFinished(() => writeText.mockRestore());
  return writeText;
};
const state = () => document.querySelector('[data-scope="clipboard"]').dataset.state;

test("サーバーの HTML から動き始めても、コピーできる", async () => {
  const writeText = spy();
  mount(Buttons, await commands.serverHtml("tests/clipboard/scenes.jsx", "Buttons"));
  await page.getByRole("button", { name: "番号をコピー" }).click();
  await expect.poll(state).toBe("copied");
  expect(writeText.mock.calls).toEqual([["EX-1042"]]);
  await expect.poll(state, { timeout: 3000 }).toBe("idle");
});

test("signal で渡した値の、押したときの内容をコピーする", async () => {
  const writeText = spy();
  const value = signal("最初");
  mount(() => <Clipboard value={value} />);
  await expect.poll(state).toBe("idle");
  value.value = "次";
  await page.getByRole("button", { name: "コピー" }).click();
  await expect.poll(state).toBe("copied");
  expect(writeText.mock.calls).toEqual([["次"]]);
});
