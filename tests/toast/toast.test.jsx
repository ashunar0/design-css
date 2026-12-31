// Toast の、自分たちで書いた動き。React 版と Hono 版に、同じ内容をそれぞれ確認する
import "@design-css/styles/dialog.css";
import "@design-css/styles/toast.css";
import { mount } from "#lib";
import { toaster } from "#ui/toast";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { App, Late } from "./scenes";
import { button, close, dialogs, moveAway, placeOf, region, show, titles, toast } from "./toast";

test("題名と説明が読み上げの対象になり、× で閉じる", async () => {
  mount(App);
  await show("保存しました", { description: "一覧に反映されます" });
  await expect.element(toast("保存しました")).toHaveAccessibleDescription("一覧に反映されます");
  const live = toast("保存しました").element().closest("[aria-live]");
  expect([live.getAttribute("aria-live"), live.getAttribute("aria-label")]).toEqual([
    "polite",
    "通知",
  ]);
  await close("保存しました").click();
  await expect.element(toast("保存しました")).not.toBeInTheDocument();
});

test("操作のボタンを押すと onClick を呼んで閉じる。closable: false では × を表示しない", async () => {
  mount(App);
  const onClick = vi.fn();
  await show("削除しました", { action: { label: "元に戻す", onClick } });
  await show("閉じない通知", { closable: false });
  await expect.element(close("削除しました")).toBeInTheDocument();
  await expect.element(close("閉じない通知")).not.toBeInTheDocument();
  await toast("削除しました").getByRole("button", { name: "元に戻す" }).click();
  expect(onClick).toHaveBeenCalledOnce();
  await expect.poll(titles).toEqual(["閉じない通知"]);
});

test("表示時間が過ぎると消える", async () => {
  mount(App);
  await moveAway();
  const changes = [];
  toaster.create({
    title: "短い通知",
    duration: 500,
    onStatusChange: ({ status }) => changes.push([status, performance.now()]),
  });
  await expect.element(toast("短い通知")).toBeVisible();
  await expect.element(toast("短い通知")).not.toBeInTheDocument();
  expect(changes.map(([status]) => status)).toEqual(["visible", "dismissing", "unmounted"]);
  expect(changes[1][1] - changes[0][1]).toBeGreaterThan(450);
});

// type: undefined を渡すと、画面全体が消えた
test("type を省略しても undefined でも標準の種類になり、更新では今の種類を残す", async () => {
  mount(App);
  const typeOf = (title) => toast(title).element().dataset.type;
  await show("省略");
  await show("undefined", { type: undefined });
  const id = await show("成功", { type: "success" });
  expect(["省略", "undefined", "成功"].map(typeOf)).toEqual(["neutral", "neutral", "success"]);

  toaster.update(id, { title: "update で更新" });
  await expect.element(toast("update で更新")).toBeVisible();
  expect(typeOf("update で更新")).toBe("success");
  toaster.create({ id, title: "同じ id で更新" });
  await expect.element(toast("同じ id で更新")).toBeVisible();
  expect(typeOf("同じ id で更新")).toBe("success");
  toaster.update(id, { title: "失敗", type: "error" });
  await expect.element(toast("失敗")).toBeVisible();
  expect(typeOf("失敗")).toBe("error");
});

// a05973f: 成功の通知だけが 2 秒で消えた
test("成功の通知も、ほかの種類と同じ 5 秒間表示する", async () => {
  mount(App);
  toaster.create({ title: "標準" });
  toaster.success({ title: "成功" });
  await expect.element(toast("成功")).toBeVisible();
  const durations = ["標準", "成功"].map((title) =>
    toast(title).element().style.getPropertyValue("--duration"),
  );
  expect(durations).toEqual(["5000ms", "5000ms"]);
});

test("Dialog と同時に出した通知は、移し終わってから見せる", async () => {
  mount(App);
  await expect.element(button("外側を開く")).toBeVisible();
  const seen = [];
  const observer = new MutationObserver(() => {
    const root = region()?.querySelector('[data-part="root"]');
    if (!root) return;
    const state = [placeOf(root), getComputedStyle(root).visibility].join();
    if (state !== seen.at(-1)) seen.push(state);
  });
  observer.observe(document.body, { subtree: true, childList: true, attributes: true });
  onTestFinished(() => observer.disconnect());
  toaster.create({ title: "同時の通知", duration: Infinity });
  button("外側を開く").element().click();
  // その前の記録は、React 版と Hono 版で、通知を描画する順番が違うので見ない
  await expect.poll(() => seen.slice(-2)).toEqual(["外側,hidden", "外側,visible"]);
});

test("一番手前の Dialog に移る。通知の上の Esc では、通知だけを閉じる", async () => {
  mount(App);
  await show("残る通知");
  const element = toast("残る通知").element();
  await button("外側を開く").click();
  await button("内側を開く").click();
  await expect.poll(() => placeOf(element)).toBe("内側");

  await show("閉じる通知");
  toast("閉じる通知").element().focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(titles).toEqual(["残る通知"]);
  expect(dialogs()).toEqual(["外側", "内側"]);

  button("内側のボタン").element().focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => [dialogs(), placeOf(element)]).toEqual([["外側"], "外側"]);
});

test("Toaster をあとから置いても、先に出した通知を表示する。外すと入れ物も消える", async () => {
  mount(Late);
  const count = document.body.children.length;
  toaster.create({ title: "先の通知", duration: Infinity });
  await button("切り替え").click();
  await expect.element(toast("先の通知")).toBeVisible();
  await button("切り替え").click();
  await expect.poll(() => [region(), document.body.children.length]).toEqual([null, count]);
  await button("切り替え").click();
  await close("先の通知").click();
  await expect.poll(titles).toEqual([]);
});
