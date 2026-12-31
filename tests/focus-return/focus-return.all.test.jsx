// Dialog を閉じたあとのフォーカスの戻り先。Safari は、クリックしたボタンにフォーカスを置かない
import "@design-css/styles/button.css";
import "@design-css/styles/combobox.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/input.css";
import "@design-css/styles/menu.css";
import "@design-css/styles/popover.css";
import "@design-css/styles/select.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { AfterFetch, fetching, InsideFocusable, Rows, rows, Sources } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const close = async () => {
  await button("完了").click();
  await expect.poll(() => document.querySelector("dialog[open]:modal")).toBeNull();
};

// e959061: open だけで開くと、Safari で押したボタンに戻らなかった
test("open だけで開いた Dialog を閉じると、押したボタンに戻る", async () => {
  mount(Sources);
  await button("編集").click();
  await close();
  await expect.element(button("編集")).toHaveFocus();
});

// f9092e9: Menu の項目から開くと、閉じたあとにフォーカスがページの先頭に戻った
// 0a454a2: Popover や Select から開いた場合も、開いたボタンに戻らなかった
test.each([
  ["Menu の項目", "button", "操作", page.getByRole("menuitem", { name: "操作から編集" })],
  ["Popover の中のボタン", "button", "詳細", button("詳細から編集")],
  ["Trigger のない Popover の中のボタン", "button", "履歴", button("履歴から編集")],
  ["Select の選択", "combobox", "処理", page.getByRole("option", { name: "差し戻し" })],
])("%s から開くと、それを開いたボタンに戻る", async (_, role, name, inner) => {
  mount(Sources);
  const opener = page.getByRole(role, { name, exact: true });
  await opener.click();
  await inner.click();
  await close();
  await expect.element(opener).toHaveFocus();
});

// fa89223: 待つ間に入力欄へ移っても、閉じるとボタンに戻っていた
test("通信を待つ間に何もしなければ、押したボタンに戻る", async () => {
  mount(AfterFetch);
  await button("取得して編集").click();
  fetching.finish();
  await close();
  await expect.element(button("取得して編集")).toHaveFocus();
});

test("通信を待つ間に画面の処理で入力欄に移すと、入力欄に戻る", async () => {
  mount(AfterFetch);
  await button("取得して編集").click();
  page.getByLabelText("番号").element().focus();
  fetching.finish();
  await close();
  await expect.element(page.getByLabelText("番号")).toHaveFocus();
});

test("ボタンを押してもフォーカスが動かない iPhone で、入力を続けると入力欄に戻る", async () => {
  mount(AfterFetch);
  const input = page.getByLabelText("番号");
  await input.click();
  const element = button("取得して編集").element();
  element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  element.click();
  await expect.element(input).toHaveFocus();
  await userEvent.keyboard("1");
  fetching.finish();
  await close();
  await expect.element(input).toHaveFocus();
});

// c58259b: 保存や削除で開いたボタンが消えると、フォーカスが失われた
// a0e343e: 閉じたあとにボタンが消えた場合も、フォーカスが失われた
test("押したボタンが消えると、returnFocusTo に移る", async () => {
  mount(Rows);
  const heading = page.getByRole("heading", { name: "取引先" });
  await button("商事").click();
  rows.remove("商事");
  await close();
  await expect.element(heading).toHaveFocus();

  await button("物流").click();
  await close();
  await expect.element(button("物流")).toHaveFocus();
  rows.remove("物流");
  await expect.element(heading).toHaveFocus();
});

test("押したボタンが消えても、ほかに移したフォーカスは動かさない", async () => {
  mount(Rows);
  await button("製作所").click();
  await close();
  await expect.element(button("製作所")).toHaveFocus();
  button("運輸").element().focus();
  rows.remove("製作所");
  await expect.element(button("製作所")).not.toBeInTheDocument();
  await expect.element(button("運輸")).toHaveFocus();
});

// a0e343e: Safari は、ボタンの外側のフォーカスできる要素にフォーカスを置く。閉じるとそこに戻っていた
test("フォーカスできる要素の中のボタンから開いても、ボタンに戻る", async () => {
  mount(InsideFocusable);
  await button("編集").click();
  await close();
  await expect.element(button("編集")).toHaveFocus();
});
