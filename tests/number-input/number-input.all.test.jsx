// NumberInput の基本の操作
import "@design-css/styles/number-input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Form } from "./scenes";

test("欄を離れると桁区切りを付け、Enter で桁区切りのない値を送信する", async () => {
  mount(Form);
  const field = page.getByRole("textbox", { name: "金額" });
  await field.fill("2345000");
  await expect.element(field).toHaveValue("2345000");
  await userEvent.tab();
  await expect.element(field).toHaveValue("2,345,000");
  await field.click();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("status")).toHaveTextContent("amount=2345000");
});
