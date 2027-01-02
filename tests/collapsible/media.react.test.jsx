// 開閉の動きと、OS の設定での見た目。CSS だけの確認なので、React 版だけで動かす
import "@design-css/styles/styles.css";
import { mount } from "#lib";
import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import hisui from "../../designs/hisui.css?inline";
import { emulateMedia } from "../lib/device.js";
import { applyDesign } from "../touch/helpers";
import { Basic, States } from "./scenes";

const root = () => document.querySelector("details");
const box = () => getComputedStyle(root(), "::details-content");
const height = () => Math.round(root().getBoundingClientRect().height);
/** 押してから 600ms の間の、1 コマごとの高さ */
async function heights(press) {
  const list = [height()];
  const start = performance.now();
  press();
  while (performance.now() - start < 600) {
    await new Promise(requestAnimationFrame);
    list.push(height());
  }
  return list;
}

beforeEach(() => applyDesign(hisui));

test("中身の高さを変えながら開閉し、終わったら切り取らない", async () => {
  await emulateMedia({ "prefers-reduced-motion": "no-preference" });
  mount(Basic);
  const trigger = page.getByText("詳細条件");
  await expect.element(trigger).toBeVisible();
  const press = () => trigger.element().click();
  const opening = await heights(press);
  const [closed, opened] = [opening[0], opening.at(-1)];
  expect(opened).toBeGreaterThan(closed + 24);
  expect(opening.toSorted((a, b) => a - b)).toEqual(opening);
  expect(opening.some((e) => e > closed && e < opened)).toBe(true);
  // 中の入力欄のフォーカスの輪が欠けないようにする
  expect(box().overflow).toBe("visible");

  const closing = await heights(press);
  expect(closing.at(-1)).toBe(closed);
  expect(closing.some((e) => e > closed && e < opened)).toBe(true);
});

test("動きを減らす設定では、すぐに開く", async () => {
  await emulateMedia({ "prefers-reduced-motion": "reduce" });
  mount(Basic);
  await page.getByText("詳細条件").click();
  await expect.poll(() => root().open).toBe(true);
  expect(root().getAnimations({ subtree: true })).toEqual([]);
  expect(box().overflow).toBe("visible");
});

test("Enter を押したままにしても、開閉を繰り返さない", async () => {
  mount(Basic);
  await expect.element(page.getByText("詳細条件")).toBeVisible();
  let toggles = 0;
  root().addEventListener("toggle", () => toggles++);
  root().querySelector("summary").focus();
  await userEvent.keyboard("{Enter>5/}");
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect([root().open, toggles]).toEqual([true, 1]);
});

test("ハイコントラストでは、矢印をシステムの色で描き、無効を GrayText にする", async () => {
  await emulateMedia({ "forced-colors": "active" });
  mount(States);
  await expect.element(page.getByText("無効", { exact: true })).toBeVisible();
  const [opened, disabled] = document.querySelectorAll("summary");
  const probe = document.body.appendChild(document.createElement("i"));
  const system = (color) => ((probe.style.color = color), getComputedStyle(probe).color);
  expect(getComputedStyle(opened, "::after").backgroundColor).toBe(system("CanvasText"));
  expect(getComputedStyle(disabled).color).toBe(system("GrayText"));
  expect(getComputedStyle(disabled).opacity).toBe("1");
  probe.remove();
});
