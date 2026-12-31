// CSS は React 版と Hono 版で同じなので、React 版だけで動かす
import "@design-css/styles/file-upload.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Form } from "./scenes";

test("キーボードで移ると、透明な入力欄の代わりに、ボタンにフォーカスの輪を表示する", async () => {
  mount(Form);
  const button = page.getByText("ファイルを選択");
  await expect.element(button).toHaveStyle({ "outline-style": "none" });
  await userEvent.tab();
  await expect.element(page.getByLabelText("領収書")).toHaveFocus();
  await expect.element(button).toHaveStyle({ "outline-style": "solid" });
});
