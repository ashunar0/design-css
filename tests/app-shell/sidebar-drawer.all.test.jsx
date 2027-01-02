// AppShell のサイドバーを、狭い画面で Drawer として開閉する
import "../../designs/hisui.css";
import "@design-css/styles/app-shell.css";
import "@design-css/styles/sidebar.css";
import "@design-css/styles/collapsible.css";
import "@design-css/styles/dialog.css";
import { mount } from "#lib";
import { afterEach, expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { Basic, Collapsed, Controlled, Router } from "./scenes";

const WIDE = [1280, 900];
const NARROW = [390, 800];
afterEach(() => page.viewport(...WIDE));

const button = (name) => page.getByRole("button", { name, exact: true });
const opener = () => button("メニューを開く");
const drawer = () => page.getByRole("dialog", { name: "メニュー", exact: true });
const settings = () => page.getByRole("dialog", { name: "設定" });
const content = () => document.querySelector('[data-part="sidebar-content"]');
const main = () => document.querySelector('[data-part="main"]');
const body = () => content().querySelector('[data-part="body"]');
const settled = () =>
  expect
    .poll(() => document.getAnimations().filter((a) => a.playState === "running").length)
    .toBe(0);
async function open() {
  await opener().click();
  await expect.element(drawer()).toBeVisible();
  await settled();
}

test("広い画面では横に並び、開閉のボタンは表示されず、Dialog として読み上げない", async () => {
  await page.viewport(...WIDE);
  mount(Basic);
  await expect.element(page.getByRole("link", { name: "請求書" })).toBeVisible();
  expect(content().getBoundingClientRect().left).toBe(0);
  expect(main().getBoundingClientRect().left).toBe(256);
  expect(body().scrollHeight).toBeGreaterThan(body().clientHeight);
  expect(opener().elements()).toHaveLength(0);
  expect(button("閉じる").elements()).toHaveLength(0);
  expect(page.getByRole("dialog").elements()).toHaveLength(0);
});

test("広い画面で、サイドバーの中から Dialog を開ける", async () => {
  await page.viewport(...WIDE);
  mount(Basic);
  await button("設定").click();
  await expect.element(settings()).toBeVisible();
  await button("キャンセル").click();
  await expect.element(settings()).not.toBeInTheDocument();
  await expect.element(button("設定")).toHaveFocus();
});

test("狭い画面では隠れていて、ボタンで開き、Esc・閉じるボタン・背面で閉じて、フォーカスが戻る", async () => {
  await page.viewport(...NARROW);
  mount(Basic);
  await expect.element(opener()).toHaveAttribute("aria-expanded", "false");
  expect(main().getBoundingClientRect().left).toBe(0);
  expect(main().getBoundingClientRect().width).toBe(390);
  expect(page.getByRole("link").elements()).toHaveLength(0);
  const closes = [
    () => userEvent.keyboard("{Escape}"),
    () => button("閉じる").click(),
    () => userEvent.click(document.documentElement, { position: { x: 370, y: 400 }, force: true }),
  ];
  for (const close of closes) {
    await open();
    await expect.poll(() => content().getBoundingClientRect().left).toBe(0);
    expect(content().getBoundingClientRect().width).toBe(256);
    expect(content().matches(":modal")).toBe(true);
    // 開いた直後の背面のクリックは、ダブルクリックの 2 回目とみなして無視する
    await new Promise((resolve) => setTimeout(resolve, 550));
    await close();
    await expect.element(drawer()).not.toBeInTheDocument();
    await expect.element(opener()).toHaveFocus();
  }
});

test("リンクで移動すると閉じる。ルーターの Link でも閉じ、新しいタブで開く操作では閉じない", async () => {
  await page.viewport(...NARROW);
  mount(Router);
  await open();
  const link = page.getByRole("link", { name: "請求書" }).element();
  link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true }));
  await new Promise((resolve) => setTimeout(resolve, 50));
  await expect.element(drawer()).toBeVisible();
  await page.getByRole("link", { name: "請求書" }).click();
  await expect.element(drawer()).not.toBeInTheDocument();
  await expect.element(page.getByText("請求書のページ")).toBeVisible();
});

test("画面の幅が変わっても、中の状態とスクロールの位置が残り、広くなると閉じる", async () => {
  await page.viewport(...NARROW);
  mount(Controlled);
  await open();
  await page.getByText("詳細", { exact: true }).click();
  await expect.element(page.getByText("詳細の内容")).toBeVisible();
  // 開くアニメーションの途中だと、Safari は高さが増えた分だけスクロールの位置をずらす
  await settled();
  body().scrollTop = 100;
  await page.viewport(...WIDE);
  await expect.poll(() => document.querySelector("output").textContent).toBe("closed");
  await expect.poll(() => content().open).toBe(false);
  await expect.element(page.getByText("詳細の内容")).toBeInTheDocument();
  await settled();
  expect(main().getBoundingClientRect().left).toBe(256);
  expect(body().scrollTop).toBe(100);
  await page.viewport(...NARROW);
  await open();
  expect(body().scrollTop).toBe(100);
  expect(content().querySelector("details").open).toBe(true);
});

test("使う側から開ける。広い画面では開かない", async () => {
  await page.viewport(...WIDE);
  mount(Controlled);
  document.querySelector("output + button").click();
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(content().open).toBe(false);
  expect(document.querySelector("output").textContent).toBe("closed");
  await page.viewport(...NARROW);
  document.querySelector("output + button").click();
  await expect.element(drawer()).toBeVisible();
});

test("中で Dialog を開いている間に画面の幅が変わっても、Dialog は閉じず、隠れない", async () => {
  await page.viewport(...NARROW);
  mount(Basic);
  await open();
  await button("設定").click();
  await page.getByRole("textbox").fill("佐藤");
  await page.viewport(...WIDE);
  await settled();
  await expect.element(settings()).toBeVisible();
  await expect.element(page.getByRole("textbox")).toHaveValue("佐藤");
  await button("キャンセル").click();
  // 中の Dialog を閉じたあとで、左の欄も閉じる
  await expect.poll(() => content().open).toBe(false);
  await button("設定").click();
  await expect.element(settings()).toBeVisible();
  await page.viewport(...NARROW);
  await settled();
  await expect.element(page.getByRole("textbox")).toBeVisible();
  await button("キャンセル").click();
  await expect.element(settings()).not.toBeInTheDocument();
  await open();
});

test("サーバーの HTML だけで、広い画面では表示され、狭い画面では隠れる", async () => {
  const html = await commands.serverHtml("tests/app-shell/scenes.jsx", "Basic");
  await page.viewport(...WIDE);
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  const rect = () => content().getBoundingClientRect();
  expect([rect().left, rect().width]).toEqual([0, 255]);
  expect(main().getBoundingClientRect().left).toBe(256);
  await page.viewport(...NARROW);
  await expect.poll(() => rect().right).toBeLessThanOrEqual(0);
  await expect.poll(() => getComputedStyle(content()).visibility).toBe("hidden");
  expect(main().getBoundingClientRect().left).toBe(0);
  expect(document.documentElement.scrollWidth).toBe(390);
  host.remove();
});

test("広い画面だけで隠せる。狭い画面では、指定した幅と名前で開く", async () => {
  await page.viewport(...WIDE);
  mount(Collapsed);
  await expect.element(page.getByText("本文")).toBeVisible();
  expect(main().getBoundingClientRect().left).toBe(0);
  await page.viewport(...NARROW);
  await opener().click();
  await expect.element(page.getByRole("dialog", { name: "業務メニュー" })).toBeVisible();
  await settled();
  expect(content().getBoundingClientRect().width).toBe(300);
});
