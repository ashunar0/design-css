// Command の基本の操作
import "@design-css/styles/command.css";
import "@design-css/styles/dialog.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { pressLikeSafari } from "../lib/composition";
import { Basic, InDialog, Links, Server } from "./scenes";

const input = page.getByRole("combobox");
const options = () =>
  [...document.querySelectorAll('[role="option"] > :nth-child(1)')].map((e) => e.textContent);
/** 読み上げソフトに伝わる、操作の対象 */
const active = () => {
  const id = document.querySelector('[role="combobox"]').getAttribute("aria-activedescendant");
  return id && document.getElementById(id).textContent.replace(/⌘.*/, "");
};

test("最初から先頭の項目が対象になり、↓・↑ で無効な項目を飛ばして移る。端まで行くと反対側に戻る", async () => {
  mount(Basic);
  await expect.poll(active).toBe("経費を申請");
  await input.click();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(active).toBe("申請一覧");
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect.poll(active).toBe("経費を申請");
  await userEvent.keyboard("{ArrowUp}");
  await expect.poll(active).toBe("取引先");
  await expect.element(input).toHaveFocus();
});

test("入力すると絞り込み、Enter で先頭の項目を選択する。フォームは送信しない", async () => {
  mount(Basic);
  await input.fill("しんせい");
  await expect.poll(options).toEqual(["経費を申請", "申請一覧"]);
  await expect.poll(active).toBe("経費を申請");
  await input.fill("ページ しんせい");
  await expect.poll(options).toEqual(["申請一覧"]);
  await expect.poll(active).toBe("申請一覧");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("list", { exact: true })).toBeVisible();
  await expect.element(page.getByText("送信 0")).toBeVisible();
});

test("変換を確定する Enter では実行しない", async () => {
  mount(Basic);
  await input.click();
  await input.fill("申請");
  await expect.poll(options).toEqual(["経費を申請", "申請一覧"]);
  pressLikeSafari(input.element(), "Enter");
  await new Promise(requestAnimationFrame);
  expect(document.querySelector("output").textContent).toBe("");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector("output").textContent).toBe("new");
});

test("マウスを乗せた項目が対象になり、押すと選択する。フォーカスは入力欄に残る", async () => {
  mount(Basic);
  await input.click();
  await page.getByRole("option", { name: "取引先" }).hover();
  await expect.poll(active).toBe("取引先");
  await page.getByRole("option", { name: "取引先" }).click();
  await expect.poll(() => document.querySelector("output").textContent).toBe("clients");
  await expect.element(input).toHaveFocus();
  await page.getByRole("option", { name: "締め処理" }).click({ force: true });
  await expect.poll(active).toBe("取引先");
  expect(document.querySelector("output").textContent).toBe("clients");
});

test("Dialog では、開くと入力欄にフォーカスし、選択すると閉じる。開き直すと文字が消えている", async () => {
  mount(InDialog);
  const open = page.getByRole("button", { name: "開く" });
  await open.click();
  await expect.element(input).toHaveFocus();
  await input.fill("取引");
  await expect.poll(options).toEqual(["取引先"]);
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(page.getByText("clients", { exact: true })).toBeVisible();
  await expect.element(open).toHaveFocus();
  await open.click();
  await expect.element(input).toHaveValue("");
  await expect.poll(options).toHaveLength(4);
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("サーバーの検索では、届くまで読み込み中と表示し、届くと先頭の項目が対象になる", async () => {
  mount(Server);
  const status = () =>
    [...document.querySelectorAll('[data-part="message"]')].map((e) => e.textContent).join("");
  await expect.poll(status).toBe("該当する候補がありません");
  await input.fill("青葉");
  await expect.poll(status).toBe("読み込み中");
  await page.getByRole("button", { name: "結果を届ける" }).click();
  await expect.poll(active).toBe("青葉商事 1");
  expect(status()).toBe("");
  await page.getByRole("button", { name: "結果なしを届ける" }).click();
  await expect.poll(status).toBe("該当する候補がありません");
  expect(active()).toBe(null);
  await page.getByRole("button", { name: "結果を届ける" }).click();
  await expect.poll(active).toBe("青葉商事 1");
});

test("リンクの項目は、Enter で移動する", async () => {
  mount(Links);
  await input.click();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(active).toBe("設定");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => decodeURIComponent(location.hash)).toBe("#設定");
  // このライブラリの Link を渡した項目も、数に入る
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.poll(() => decodeURIComponent(location.hash)).toBe("#ヘルプ");
  history.replaceState(null, "", " ");
});
