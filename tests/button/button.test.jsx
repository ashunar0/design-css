import "@design-css/styles/button.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Blocked } from "./scenes";

test("処理中のボタンと無効なリンクは、フォーカスできるが押せない", async () => {
  mount(Blocked);
  for (const name of ["処理中", "無効なリンク"]) {
    const target = page.getByText(name, { exact: true });
    // CSS でクリックが届かない場合も、処理が呼ばれないことを確認する
    target.element().click();
    target.element().focus();
    await expect.element(target).toHaveFocus();
    await userEvent.keyboard("{Enter}");
  }
  await page.getByRole("button", { name: "押せる" }).click();
  await expect.poll(() => document.querySelector("output").textContent).toBe("押せる");
  expect(location.hash).toBe("");
});
