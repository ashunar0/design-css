// SegmentGroup の選択、キーボード操作、フォームでの送信とリセット
import "@design-css/styles/segment-group.css";
import "@design-css/styles/field.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { Basic, Controlled, InField, Narrow, States } from "./scenes";

const radio = (group, name) =>
  page.getByRole("radiogroup", { name: group }).getByRole("radio", { name, exact: true });

test("クリックと矢印キーで選択する", async () => {
  mount(Basic);
  await radio("表示", "カード").click();
  await expect.element(radio("表示", "カード")).toBeChecked();
  // Safari は、クリックした radio にフォーカスを置かない
  radio("表示", "カード").element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(radio("表示", "カレンダー")).toBeChecked();
  await expect.element(radio("表示", "カレンダー")).toHaveFocus();
  await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
  await expect.element(radio("表示", "一覧")).toBeChecked();
});

test("使う側が値を変えなければ、選択は変わらない", async () => {
  mount(Controlled);
  await radio("使う側が持つ", "一覧").click();
  await expect.element(page.getByTestId("value")).toHaveTextContent("list 0");
  await radio("断る", "一覧").click();
  await expect.element(page.getByTestId("value")).toHaveTextContent("list 1");
  await expect.element(radio("断る", "カード")).toBeChecked();
});

test("無効と読み取り専用では、選択が変わらない", async () => {
  mount(States);
  await expect.element(radio("無効", "カード")).toBeDisabled();
  radio("固定", "カード").element().click();
  await expect.element(radio("固定", "一覧")).toBeChecked();
  radio("固定", "一覧").element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(radio("固定", "一覧")).toBeChecked();
});

test("Field のラベル、説明、エラー、必須を伝え、フォームで送信とリセットができる", async () => {
  mount(InField);
  const group = page.getByRole("radiogroup", { name: "端数処理" });
  await expect.element(group).toHaveAttribute("aria-invalid", "true");
  await expect.element(group).toHaveAttribute("aria-required", "true");
  await expect
    .element(group)
    .toHaveAccessibleDescription("選択してください。 次回から反映されます。");

  // 必須の項目を選択するまで送信されない
  await page.getByRole("button", { name: "送信" }).click();
  expect(sent()).toBe("");
  await radio("端数処理", "一覧").click();
  await radio("任せる", "一覧").click();
  await page.getByRole("button", { name: "送信" }).click();
  await expect.poll(sent).toBe("required=list&own=list&locked=card");

  await page.getByRole("button", { name: "リセット" }).click();
  await expect.element(radio("任せる", "カード")).toBeChecked();
  await expect.element(radio("端数処理", "一覧")).not.toBeChecked();
});

/** 選択中の面の左端。anchor positioning に未対応のブラウザでは、項目に直接付くので undefined */
const thumb = () => {
  const control = document.querySelector('[data-part="control"]');
  const style = getComputedStyle(control, "::before");
  return style.display === "none" ? undefined : Math.round(parseFloat(style.width));
};

test("選択中の面が、選択中の項目と同じ幅になる", async () => {
  mount(Basic);
  await radio("表示", "カレンダー").click();
  const item = [...document.querySelectorAll('[data-part="item"]')].at(-1);
  if (thumb() === undefined)
    return expect(getComputedStyle(item).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  await expect.poll(thumb).toBe(Math.round(item.getBoundingClientRect().width));
});

test("入りきらない場合は、キーボードで選択した項目までスクロールする", async () => {
  mount(Narrow);
  const control = document.querySelector('[data-part="control"]');
  expect(control.getBoundingClientRect().width).toBeLessThanOrEqual(160);
  await expect.element(radio("狭い", "一覧")).toBeChecked();
  radio("狭い", "一覧").element().focus();
  await userEvent.keyboard("{ArrowRight}{ArrowRight}");
  await expect.element(radio("狭い", "カレンダー")).toBeChecked();
  await expect.poll(() => control.scrollLeft).toBeGreaterThan(0);
});
