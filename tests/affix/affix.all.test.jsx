// Affix の読み上げと、Field との結び付き
import "@design-css/styles/affix.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { All, InForm } from "./scenes";

const described = (element) =>
  (element.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent);

test("前後の文字を、入力欄の説明にする。Field の名前・補足文・エラー・無効も伝わる", async () => {
  mount(All);
  const day = page.getByRole("textbox", { name: "締め日" });
  await expect.element(day).toHaveAttribute("aria-invalid", "true");
  await expect
    .poll(() => described(day.element()).toSorted())
    .toEqual(["エラー", "日", "毎月", "補足"].toSorted());
  expect(described(page.getByRole("textbox", { name: "件数" }).element())).toEqual(["件"]);
  await expect.element(page.getByRole("textbox", { name: "郵便番号" })).toBeDisabled();
  await expect.element(page.getByRole("combobox", { name: "国" })).toBeDisabled();
});

test("前に置いた入力欄には、Field の名前と必須を渡さない", async () => {
  mount(InForm);
  const days = page.getByRole("textbox", { name: "支払期限" });
  await expect.element(days).toBeRequired();
  expect(document.querySelectorAll(`[id="${days.element().id}"]`)).toHaveLength(1);
  await expect
    .element(page.getByRole("combobox", { name: "起算日" }))
    .not.toHaveAttribute("aria-required", "true");
  await days.fill("30");
  await userEvent.keyboard("{Enter}");
  await expect.poll(sent).toBe("from=月末&days=30");
});
