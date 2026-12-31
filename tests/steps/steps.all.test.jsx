// Steps の基本の操作
import "@design-css/styles/steps.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Flow } from "./scenes";

const content = (name) => page.getByRole("group", { name, exact: true });

test("押したボタンが消えても、新しい段階の中身にフォーカスを移す", async () => {
  mount(Flow);
  await expect.element(content("ファイル選択")).not.toHaveFocus();
  for (const [button, name] of [
    ["次へ", "内容確認"],
    ["取り込む", "取り込み完了"],
    ["続けて取り込む", "ファイル選択"],
  ]) {
    (await page.getByRole("button", { name: button }).findElement()).focus();
    await userEvent.keyboard("{Enter}");
    await expect.element(content(name)).toHaveFocus();
    expect(page.getByRole("group").elements()).toHaveLength(1);
  }
});
