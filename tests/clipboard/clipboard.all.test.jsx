// Clipboard の操作。クリップボードの許可はブラウザごとに違うので、書き込みは置き換える
import "@design-css/styles/clipboard.css";
import { mount } from "#lib";
import { beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Buttons, Changing } from "./scenes";

let writeText;
beforeEach(() => {
  writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  return () => writeText.mockRestore();
});

const button = (name) => page.getByRole("button", { name, exact: true });
const root = (name) => button(name).element().closest('[data-scope="clipboard"]');
const result = (name) => [
  root(name).dataset.state,
  root(name).querySelector('[role="status"]').textContent,
];
const drawing = (name) => button(name).element().querySelector("svg").innerHTML;

test("マウスで押すと、値をコピーし、アイコンと読み上げの文で伝えて、元に戻る", async () => {
  mount(Buttons);
  await button("番号をコピー").click();
  const before = drawing("リンクをコピー");
  await expect.poll(() => result("番号をコピー")).toEqual(["copied", "コピーしました"]);
  expect(drawing("番号をコピー")).not.toBe(before);
  expect(writeText.mock.calls).toEqual([["EX-1042"]]);
  // ほかのボタンは変わらない
  expect(result("リンクをコピー")).toEqual(["idle", ""]);
  await expect.poll(() => result("番号をコピー"), { timeout: 3000 }).toEqual(["idle", ""]);
  expect(drawing("番号をコピー")).toBe(before);
});

test.each(["{Enter}", " "])("キーボード（%s）で押しても、フォーカスが残る", async (key) => {
  mount(Buttons);
  await expect.element(button("リンクをコピー")).toBeVisible();
  const element = button("リンクをコピー").element();
  const width = element.offsetWidth;
  element.focus();
  await userEvent.keyboard(key);
  await expect.poll(() => result("リンクをコピー")[0]).toBe("copied");
  expect(document.activeElement).toBe(element);
  // 文字も幅も変わらない
  expect([element.textContent, element.offsetWidth]).toEqual(["リンクをコピー", width]);
  expect(writeText.mock.calls).toEqual([["https://example.com"]]);
});

test("コピーできなかったことも、アイコンと読み上げの文で伝える", async () => {
  writeText.mockRejectedValue(new Error("拒否"));
  mount(Buttons);
  await button("番号をコピー").click();
  await expect.poll(() => result("番号をコピー")).toEqual(["failed", "コピーできませんでした"]);
  expect(drawing("番号をコピー")).not.toBe(drawing("リンクをコピー"));
});

test("onClick で取り消すと、コピーしない", async () => {
  mount(Buttons);
  await button("取り消し").click();
  await button("番号をコピー").click();
  await expect.poll(() => result("番号をコピー")[0]).toBe("copied");
  expect(writeText.mock.calls).toEqual([["EX-1042"]]);
  expect(result("取り消し")[0]).toBe("idle");
});

test("押したときの値をコピーする。文と表示する時間を変えられる", async () => {
  mount(Changing);
  await button("次へ").click();
  await button("コピー").click();
  await expect.poll(() => result("コピー")).toEqual(["copied", "クリップボードに保存しました"]);
  expect(writeText.mock.calls).toEqual([["2 件目"]]);
  await expect.poll(() => result("コピー"), { timeout: 1000 }).toEqual(["idle", ""]);
  writeText.mockRejectedValue(new Error("拒否"));
  await button("コピー").click();
  await expect.poll(() => result("コピー")).toEqual(["failed", "保存できませんでした"]);
});

test("読み上げ用の文で、囲む要素がスクロールしない", async () => {
  mount(() => (
    <div id="box" style={{ overflow: "auto", width: "200px", height: "60px" }}>
      <Buttons />
    </div>
  ));
  await expect.element(button("番号をコピー")).toBeVisible();
  for (const status of document.querySelectorAll('[role="status"]')) {
    const { left, right } = status.getBoundingClientRect();
    const parent = status.parentElement.getBoundingClientRect();
    expect([left >= parent.left - 1, right <= parent.right + 1]).toEqual([true, true]);
  }
});
