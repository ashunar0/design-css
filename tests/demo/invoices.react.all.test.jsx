// 見本の画面（請求書の一覧と編集）。複数のコンポーネントを組み合わせた画面を、キーボードだけで操作する。
import "@design-css/styles/styles.css";
import "../../demo/demo.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, server, userEvent } from "vitest/browser";
import { App } from "../../demo/app";
import { applyDesign } from "../../demo/design";

/** フォーカスのある要素の名前 */
const focused = () => {
  const element = document.activeElement;
  const name =
    element.getAttribute("aria-label") ?? element.labels?.[0]?.innerText ?? element.innerText;
  return name.replace(/必須$/, "").trim();
};
/** Safari は、Option を押さないと、Tab でボタンに移らない */
const TAB = server.browser === "webkit" ? "{Alt>}{Tab}{/Alt}" : "{Tab}";
/** 名前が一致する要素にフォーカスが移るまで Tab を押す */
async function tabTo(name) {
  for (let count = 0; count < 60; count++) {
    await userEvent.keyboard(TAB);
    if (focused().startsWith(name)) return;
  }
  throw new Error(`Tab で「${name}」に移動できない（最後の位置: ${focused()}）`);
}
const isFocused = (name) => expect.poll(focused).toBe(name);
const focusedRole = (role) => expect.poll(() => document.activeElement.role).toBe(role);
const replace = (text) => userEvent.keyboard(`{ControlOrMeta>}a{/ControlOrMeta}${text}`);

const table = () => page.getByRole("table", { name: "請求書" });
const count = () => Number.parseInt(document.querySelector(".toolbar [role=status]").textContent);
const tags = () =>
  page
    .getByRole("group", { name: "絞り込みの条件" })
    .element()
    .querySelectorAll('[data-part="root"]');

test("絞り込み、編集、入力エラーの修正、保存まで、キーボードだけで進められる", async () => {
  applyDesign("hisui", "light");
  mount(() => <App initialPage="invoices" initialDesign="hisui" initialTheme="light" />);
  await expect.poll(count).toBe(96);

  // ステータスと取引先で絞り込む
  await tabTo("検索");
  await userEvent.keyboard(`${TAB}{Enter}`);
  await focusedRole("listbox");
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.poll(() => tags().length).toBe(1);
  await userEvent.keyboard("{Escape}");
  await focusedRole("combobox");
  await userEvent.keyboard(`${TAB}`);
  await userEvent.type(document.activeElement, "製作所");
  await expect.poll(() => page.getByRole("option").elements().length).toBe(1);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => tags().length).toBe(2);
  await userEvent.keyboard("{Escape}");
  expect(count()).toBeLessThan(96);

  // 条件を 1 つ外すと、次の条件に移る
  await tabTo("ステータス「");
  await userEvent.keyboard("{Enter}");
  await isFocused("取引先「サンプル製作所」を外す");

  // 1 行目を編集する
  const id = table().getByRole("rowheader").first().element().textContent;
  await tabTo(`${id} の操作`);
  await userEvent.keyboard("{Enter}");
  await focusedRole("menu");
  await userEvent.keyboard("{Enter}");
  const dialog = page.getByRole("dialog", { name: "請求書を編集" });
  await expect.element(dialog).toBeVisible();

  // 2 つの欄がエラーなら、先にある欄に移る
  await tabTo("請求日");
  await replace("{Backspace}");
  await tabTo("金額");
  await replace("0{Enter}");
  await expect.element(dialog.getByText("請求日を入力してください。")).toBeVisible();
  await isFocused("請求日");

  // カレンダーは、Esc で閉じても Dialog は閉じない
  await userEvent.keyboard(`2026-12-01${TAB}{Enter}`);
  const calendar = dialog.getByRole("application", { name: "カレンダー" });
  const isInCalendar = () => calendar.query()?.contains(document.activeElement);
  await expect.poll(isInCalendar).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.element(calendar).not.toBeInTheDocument();
  await expect.poll(() => document.activeElement.tagName).toBe("BUTTON");
  await userEvent.keyboard("{Enter}");
  await expect.poll(isInCalendar).toBe(true);
  await userEvent.keyboard("{ArrowRight}{Enter}");
  await expect.element(dialog.getByRole("textbox", { name: "請求日" })).toHaveValue("2026/12/02");

  await tabTo("金額");
  await replace("0{Enter}");
  await expect.element(dialog.getByText("1 以上の整数を入力してください。")).toBeVisible();
  await isFocused("金額");
  await replace("123456");
  await tabTo("保存");
  await userEvent.keyboard("{Enter}");
  await expect.element(dialog.getByRole("button", { name: "保存" })).toHaveAttribute("aria-busy");
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(page.getByText(`${id} を保存しました`)).toBeVisible();
  const row = table().getByRole("row", { name: id, exact: false });
  await expect.element(row.getByText("¥123,456")).toBeVisible();
  await isFocused(`${id} の操作`);
});
