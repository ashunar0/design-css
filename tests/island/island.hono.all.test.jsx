// Hono 版だけの確認。サーバーの HTML から動き始めるアイランド
import "@design-css/styles/button.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/field.css";
import { mount } from "#lib";
import { render } from "hono/jsx/dom";
import { signal } from "hono/jsx/signal";
import { expect, onTestFinished, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { Editor, Guide } from "./island";

const html = (name) => commands.serverHtml("tests/island/island.jsx", name);

test("Dialog で入力してエラーを直し、保存すると、閉じて元のボタンにフォーカスが戻る", async () => {
  mount(Editor, await html("Editor"));
  const edit = page.getByRole("button", { name: "編集" });
  const save = page.getByRole("button", { name: "保存" });
  const input = page.getByRole("textbox", { name: "題名" });
  (await edit.findElement()).focus();
  await userEvent.keyboard("{Enter}");
  await input.fill("");
  await save.click();
  await expect.element(page.getByText("題名を入力してください")).toBeVisible();
  await expect.element(input).toHaveAttribute("aria-invalid", "true");

  // signal で描き直しても、続けて入力できる
  await input.click();
  await userEvent.keyboard("abc");
  await expect.element(input).toHaveValue("abc");
  await expect.element(input).toHaveFocus();
  await save.click();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByRole("status")).toHaveTextContent("abc");
  await expect.element(edit).toHaveFocus();
});

test("JS が届く前に押すと、対応しているブラウザでは開き、動き始めたあとも開閉できる", async () => {
  const root = document.body.appendChild(document.createElement("div"));
  root.innerHTML = await html("Guide");
  const open = page.getByRole("button", { name: "説明を表示" });
  const guide = page.getByRole("dialog", { name: "説明" });
  await open.click();
  // command と commandfor で、JS がなくても開く
  const isNative = "commandForElement" in HTMLButtonElement.prototype;
  expect(guide.elements()).toHaveLength(isNative ? 1 : 0);

  const isShown = signal(true);
  onTestFinished(() => void (isShown.value = false));
  const Page = () => (isShown.value ? <Guide /> : null);
  render(<Page />, root);
  await expect.element(guide).not.toBeInTheDocument();
  await open.click();
  await expect.element(guide).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(guide).not.toBeInTheDocument();
});
