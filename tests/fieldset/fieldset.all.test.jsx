// Fieldset の読み上げと、まとめて無効にする動作
import "@design-css/styles/fieldset.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { sent } from "../field/form";
import { Described, Everything, InForm } from "./scenes";

test("legend が名前に、補足文とエラー文が説明になる。エラーがない間は、エラー文を表示しない", async () => {
  mount(Described);
  const group = (name) => page.getByRole("group", { name, exact: false });
  await expect.element(group("請求先")).toHaveAccessibleDescription("補足");
  await expect.element(group("連絡先")).toHaveAccessibleDescription("エラー");
  await expect.element(group("備考")).not.toHaveAttribute("aria-describedby");
  await expect.element(page.getByText("必須")).toBeVisible();
  expect(page.getByText("エラー").elements()).toHaveLength(1);
});

test("中の入力欄とボタンを、まとめて無効にする。元に戻すと、すべて操作できる", async () => {
  mount(Everything);
  const root = page.getByRole("group", { name: "外側" });
  await expect.element(root).toBeVisible();
  const inside = (selector) => [...root.element().querySelectorAll(selector)];
  const enabled = () =>
    inside("input:not([type=hidden]), textarea, button, select")
      .filter((e) => !e.matches(":disabled"))
      .map((e) => e.outerHTML);
  /** 自分で無効の見た目を付ける部品の数 */
  const marked = () => inside("[data-disabled]").length;
  const before = enabled().length;
  expect([before > 30, marked()]).toEqual([true, 0]);

  const toggle = page.getByRole("button", { name: "切り替え" });
  await toggle.click();
  await expect.poll(enabled).toEqual([]);
  // NumberInput・PasswordInput・DatePicker・FileUpload などの枠。Field の中と外の両方に付く
  const scopes = () =>
    [...new Set(inside("[data-disabled]").map((e) => e.dataset.scope))].toSorted();
  await expect
    .poll(scopes)
    .toEqual(expect.arrayContaining(["date-picker", "file-upload", "number-input"]));
  await toggle.click();
  await expect.poll(() => [enabled().length, marked()]).toEqual([before, 0]);
});

test("無効にした入力欄の値は送信しない", async () => {
  mount(InForm);
  await page.getByRole("button", { name: "送信" }).click();
  await expect.poll(sent).toBe("count=1");
});
