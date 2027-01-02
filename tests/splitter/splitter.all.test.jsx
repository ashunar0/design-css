// Splitter の基本の操作
import "@design-css/styles/splitter.css";
import "@design-css/styles/dialog.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";
import {
  Basic,
  Collapsible,
  CollapsibleEnd,
  Disabled,
  InDialog,
  Nested,
  Pixels,
  Saved,
  Vertical,
  WithContext,
} from "./scenes";

const handle = () => page.getByRole("separator").first();
const now = () => Math.round(Number(handle().element().getAttribute("aria-valuenow")));
const panel = (id) => document.querySelector(`[data-part="panel"][data-id="${id}"]`);

test("矢印キーで 1% ずつ、Shift と一緒なら 10% ずつ動き、最小と最大で止まる", async () => {
  mount(Basic);
  handle().element().focus();
  await expect.poll(now).toBe(40);
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(now).toBe(41);
  await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
  await expect.poll(now).toBe(31);
  await userEvent.keyboard("{Home}");
  await expect.poll(now).toBe(20);
  await userEvent.keyboard("{End}");
  await expect.poll(now).toBe(80);
  await userEvent.keyboard("{ArrowDown}");
  expect(now()).toBe(80);
});

test("縦では ↑・↓ で動く。名前は向きに合わせる", async () => {
  mount(Vertical);
  await expect.element(page.getByRole("separator", { name: "高さを調整" })).toBeVisible();
  handle().element().focus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect.poll(now).toBe(42);
  await expect.poll(() => Math.round(panel("a").getBoundingClientRect().height)).toBe(84);
});

test("無効のときは、フォーカスも移動もできない", async () => {
  mount(Disabled);
  const element = handle().element();
  expect(element.tabIndex).toBe(-1);
  expect(element.getAttribute("aria-disabled")).toBe("true");
});

/**
 * 本物のマウスで動かす。Firefox では、同時に動いているほかのテストのマウスの操作が混ざり、途中で離したことに
 * なるので、イベントを直接送る
 */
async function drag(from, to, y) {
  if (server.browser !== "firefox") {
    const targetPosition = { x: to, y };
    await userEvent.dragAndDrop(handle(), document.body, {
      targetPosition,
      force: true,
      steps: 10,
    });
    return;
  }
  const send = async (type, clientX, buttons) => {
    const init = { clientX, clientY: y, buttons, bubbles: true, cancelable: true };
    const target = document.elementFromPoint(clientX, y);
    target.dispatchEvent(
      new PointerEvent(type, { ...init, pointerType: "mouse", isPrimary: true }),
    );
    await new Promise(requestAnimationFrame);
  };
  // 直接送ったイベントには実際のポインターがなく、例外になる
  handle().element().setPointerCapture = () => {};
  await send("pointermove", from, 0);
  await send("pointerdown", from, 1);
  for (let step = 1; step <= 10; step++)
    await send("pointermove", from + ((to - from) * step) / 10, 1);
  await send("pointerup", to, 0);
}

test("ドラッグで大きさが変わり、iframe の上を通っても止まらず、文字を選択しない。離すと onResizeEnd が呼ばれる", async () => {
  mount(Saved);
  await expect.poll(() => panel("a").getBoundingClientRect().width).toBeCloseTo(160, 0);
  const box = panel("a").getBoundingClientRect();
  await drag(box.left + 160, box.left + 240, box.top + 20);
  await expect.poll(() => document.querySelector("output").textContent).toBe("60+40");
  expect(panel("a").getBoundingClientRect().width).toBeCloseTo(240, -1);
  expect(getSelection().toString()).toBe("");
  // 離したあとは、中身を操作できる
  await expect.poll(() => getComputedStyle(panel("b")).pointerEvents).toBe("auto");
});

test("大きさを 0 にすると、中にキーボードで移れない。戻すと見える", async () => {
  mount(Collapsible);
  await page.getByRole("button", { name: "隠す" }).click();
  await expect.poll(() => getComputedStyle(panel("a")).visibility).toBe("hidden");
  await expect.poll(now).toBe(0);
  await page.getByRole("button", { name: "戻す" }).click();
  await expect.element(page.getByText("左")).toBeVisible();
  // Enter でも切り替わる
  handle().element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(now).toBe(0);
  await userEvent.keyboard("{Enter}");
  await expect.poll(now).toBe(40);
});

test("Enter で後ろの領域を折りたたみ、元の大きさに戻る。どちらも onResizeEnd が呼ばれる", async () => {
  mount(CollapsibleEnd);
  const saved = () => document.querySelector("output").textContent;
  handle().element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(saved).toBe("41+59");
  await userEvent.keyboard("{Enter}");
  await expect.poll(saved).toBe("100+0");
  await userEvent.keyboard("{Enter}");
  await expect.poll(saved).toBe("41+59");
});

test("Context で大きさを読み、変えられる", async () => {
  mount(WithContext);
  await expect.element(page.getByText("40", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "半分にする" }).click();
  await expect.element(page.getByText("50", { exact: true })).toBeVisible();
});

test("入れ子では、操作した境界だけが動く", async () => {
  mount(Nested);
  const [outer, inner] = page.getByRole("separator").elements();
  inner.focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => inner.getAttribute("aria-valuenow")).toBe("51");
  expect(outer.getAttribute("aria-valuenow")).toBe("40");
});

test("Dialog の中でも、開いたときに大きさが決まり、動かせる", async () => {
  mount(InDialog);
  await page.getByRole("button", { name: "開く" }).click();
  await expect.element(handle()).toBeVisible();
  // 大きさは、表示したあとに決まる
  await new Promise((resolve) => setTimeout(resolve, 100));
  handle().element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(now).toBe(41);
});

/** サーバーの HTML と、動き始めたあとの境界の位置 */
async function positions(Scene, name) {
  const html = await commands.serverHtml("tests/splitter/scenes.jsx", name);
  const box = document.createElement("div");
  box.innerHTML = html;
  document.body.append(box);
  const before = box.querySelector('[role="separator"]').getBoundingClientRect().left;
  box.remove();
  mount(Scene, html);
  await new Promise((resolve) => setTimeout(resolve, 200));
  return [before, handle().element().getBoundingClientRect().left];
}

test("サーバーの HTML と、動き始めたあとで、境界の位置が変わらない", async () => {
  const [before, after] = await positions(Basic, "Basic");
  expect(before).toBeGreaterThan(150);
  expect(Math.abs(after - before)).toBeLessThan(0.1);
});

test("px で指定した大きさでも、ずれは 1px 未満", async () => {
  const [before, after] = await positions(Pixels, "Pixels");
  expect(before).toBeGreaterThan(150);
  expect(Math.abs(after - before)).toBeLessThan(1);
});
