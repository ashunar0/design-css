// Drawer の位置、スクロール、基本の操作
import "@design-css/styles/date-picker.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/drawer.css";
import "@design-css/styles/input.css";
import "@design-css/styles/select.css";
import "@design-css/styles/sidebar.css";
import "@design-css/styles/toast.css";
import { mount } from "#lib";
import { toaster } from "#ui/toast";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Contents, Form, Long, Placements } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const opened = () =>
  [...document.querySelectorAll("dialog[open]")].map((e) => e.querySelector("h2").textContent);
const drawer = () => document.querySelector('dialog[open][data-scope="drawer"]');
const part = (name) => drawer().querySelector(`[data-scope="drawer"][data-part="${name}"]`);

/** 開いて、動きが終わるまで待つ */
async function open(name) {
  await button(name).click();
  await expect.poll(drawer).not.toBeNull();
  await expect.poll(() => drawer().getAnimations()).toEqual([]);
}
async function setViewport(width, height) {
  onTestFinished(() => page.viewport(1280, 900));
  await page.viewport(width, height);
}
/** 画面の端からの距離 */
const gaps = () => {
  const { top, right, bottom, left } = drawer().getBoundingClientRect();
  return [top, innerWidth - right, innerHeight - bottom, left].map(Math.round);
};
/** 要素の四隅が画面に表示され、ほかの要素に隠れていないか。見出しの右の余白には × が重なるので、余白は除く */
const isVisible = (element) => {
  const { top, right: outer, bottom, left } = element.getBoundingClientRect();
  const right = outer - Number.parseFloat(getComputedStyle(element).paddingRight);
  return [
    [left + 4, top + 4],
    [right - 4, top + 4],
    [left + 4, bottom - 4],
    [right - 4, bottom - 4],
  ].every(([x, y]) => element.contains(document.elementFromPoint(x, y)));
};
/** 背面を押して閉じる。開いた直後の 0.5 秒はダブルクリックとみなして無視するので、閉じるまで押す */
const clickOutside = (position) =>
  expect
    .poll(
      async () => {
        await page.elementLocator(document.documentElement).click({ position });
        return opened();
      },
      { timeout: 5000 },
    )
    .toEqual([]);

test("画面の端に付け、左右は高さいっぱい、下は中身の高さにする", async () => {
  mount(Placements);
  for (const [name, expected] of [
    ["標準", [0, 0, 0, 1280 - 384]],
    ["左", [0, 1280 - 384, 0, 0]],
  ]) {
    await open(name);
    expect(gaps()).toEqual(expected);
    await userEvent.keyboard("{Escape}");
    await expect.poll(opened).toEqual([]);
  }
  await open("下");
  const [top, ...others] = gaps();
  expect(others).toEqual([0, 0, 0]);
  expect(top).toBeGreaterThan(600);
});

test("390px の幅では、背面を 56px 残し、押すと閉じてボタンに戻る", async () => {
  await setViewport(390, 844);
  mount(Placements);
  for (const [name, expected, outside] of [
    ["標準", [0, 0, 0, 56], { x: 20, y: 400 }],
    ["左", [0, 56, 0, 0], { x: 370, y: 400 }],
  ]) {
    await open(name);
    expect(gaps()).toEqual(expected);
    await clickOutside(outside);
    await expect.element(button(name)).toHaveFocus();
  }
  await open("下");
  await clickOutside({ x: 200, y: 20 });
  await expect.element(button("下")).toHaveFocus();
});

test("Body があると、見出しと × と Footer を残して、Body の中だけがスクロールする", async () => {
  mount(Long);
  for (const name of ["Body あり", "下の Body あり"]) {
    await open(name);
    const fixed = ["title", "close-button", "footer"].map(part);
    expect(fixed.map(isVisible)).toEqual([true, true, true]);
    expect(drawer().scrollHeight).toBe(drawer().clientHeight);
    part("body").scrollTo(0, 1e5);
    expect(part("body").scrollTop).toBeGreaterThan(500);
    expect(isVisible(part("body").lastElementChild)).toBe(true);
    expect(fixed.map(isVisible)).toEqual([true, true, true]);
    await userEvent.keyboard("{Escape}");
    await expect.poll(opened).toEqual([]);
  }
});

test("Body がないと、全体がスクロールし、末尾のボタンまで表示できる", async () => {
  mount(Long);
  await open("Body なし");
  expect(isVisible(part("footer"))).toBe(false);
  drawer().scrollTo(0, 1e5);
  expect(isVisible(part("footer"))).toBe(true);
});

// Firefox は、:has() で調べる要素をあとから足すと、見た目を更新しないことがある
test("フォームで囲み、開くたびに中身を描く場合も、Footer が残る", async () => {
  mount(Form);
  for (let count = 0; count < 2; count++) {
    await open("経費を登録");
    expect(["title", "footer"].map((name) => isVisible(part(name)))).toEqual([true, true]);
    expect(part("body").scrollHeight).toBeGreaterThan(part("body").clientHeight);
    await userEvent.keyboard("{Escape}");
    await expect.poll(opened).toEqual([]);
    await expect.element(button("経費を登録")).toHaveFocus();
    await expect.poll(() => document.querySelector("dialog form")).toBeNull();
  }
});

test("中の Select の一覧とカレンダーが、切れずに表示される", async () => {
  await setViewport(390, 844);
  mount(Form);
  await open("経費を登録");
  await page.getByRole("combobox", { name: "区分" }).click();
  const list = page.getByRole("listbox");
  await expect.element(list).toBeVisible();
  await expect.poll(() => isVisible(list.element())).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.element(list).not.toBeInTheDocument();
  expect(opened()).toEqual(["経費の登録"]);

  await button("カレンダーを開く").click();
  const calendar = page.getByRole("application");
  await expect.element(calendar).toBeVisible();
  await expect.poll(() => isVisible(calendar.element())).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.element(calendar).not.toBeInTheDocument();
  expect(opened()).toEqual(["経費の登録"]);
});

test("中から開いた Dialog は、Esc でそれだけを閉じ、フォーカスが順に戻る", async () => {
  mount(Form);
  await open("経費を登録");
  await button("破棄").click();
  await expect.poll(opened).toEqual(["経費の登録", "破棄しますか？"]);
  await expect.element(button("やめる")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual(["経費の登録"]);
  await expect.element(button("破棄")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual([]);
  await expect.element(button("経費を登録")).toHaveFocus();
});

test("開いている間の通知は Drawer の中に移り、押しても Drawer は閉じず、閉じると外に戻る", async () => {
  onTestFinished(() => void toaster.remove());
  mount(Form);
  await open("経費を登録");
  await button("保存").click();
  const toast = page.getByRole("status", { name: "保存しました" });
  await expect.element(toast).toBeVisible();
  expect(part("layer").contains(toast.element())).toBe(true);
  await toast.click();
  expect(opened()).toEqual(["経費の登録"]);
  // 通知にフォーカスが移っているので、Drawer に戻してから閉じる
  part("close-button").querySelector("button").focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toEqual([]);
  await expect.element(toast).toBeVisible();
  expect(toast.element().closest("dialog")).toBeNull();
});

test("目次のリンクを押すと、閉じて見出しに移り、現在のページが変わる", async () => {
  onTestFinished(() => history.replaceState(null, "", location.pathname + location.search));
  mount(Contents);
  await open("目次を開く");
  const link = page.getByRole("link", { name: "使い方" });
  await link.click();
  await expect.poll(opened).toEqual([]);
  await expect
    .poll(() => Math.abs(document.querySelector("#usage").getBoundingClientRect().top))
    .toBeLessThan(2);
  await open("目次を開く");
  await expect.element(link).toHaveAttribute("aria-current", "page");
});
