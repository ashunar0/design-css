// FileUpload の基本の操作
import "@design-css/styles/file-upload.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { file, state, upload } from "./files";
import { Form } from "./scenes";

test("2 回に分けて選択すると足され、一覧と同じファイルを送信する", async () => {
  mount(Form);
  await upload(file("a.pdf"), file("b.pdf", { size: 20 }));
  await expect.poll(state).toEqual([["a.pdf", "b.pdf"], [], ["a.pdf", "b.pdf"]]);
  await upload(file("c.pdf", { size: 30 }));
  const all = ["a.pdf", "b.pdf", "c.pdf"];
  await expect.poll(state).toEqual([all, [], all]);
  await page.getByRole("button", { name: "送信" }).click();
  await expect.element(page.getByRole("status")).toHaveTextContent("a.pdf(10),b.pdf(20),c.pdf(30)");
});
