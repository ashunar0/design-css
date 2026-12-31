// Dialog を開いた直後に背面を押したとき、ダブルクリックや押している途中とみなして閉じない処理
import "@design-css/styles/dialog.css";
import "@design-css/styles/input.css";
import { mount } from "#lib";
import { expect, test, vi } from "vitest";
import { cdp, page } from "vitest/browser";
import { putFinger } from "../lib/device.js";
import { AlreadyOpen, Corner } from "./scenes";

const dialog = () => document.querySelector("dialog");
const isOpen = () => dialog()?.open ?? false;
const open = async () => {
  page.getByRole("button", { name: "開く" }).element().click();
  await expect.poll(isOpen).toBe(true);
};
/** 背面のクリックや Android の「戻る」でブラウザが送るイベント */
const requestClose = () => dialog().dispatchEvent(new Event("cancel", { cancelable: true }));

// eaec8e4: 押した時刻ではなく処理した時刻で判定していて、処理が詰まると閉じた
// 2c0ec96: 開いた直後の Chromium は、背面を押した pointerdown を html に届けることがあり、閉じた
test.each([
  ["開いて 0.1 秒後に押し、処理が遅れた場合は閉じない", { pressed: 100, handled: 900 }, true],
  ["開いて 0.7 秒後に押した場合は閉じる", { pressed: 700, handled: 900 }, false],
  ["開く処理が遅れ、開く前に押していた場合は閉じない", { pressed: -100, handled: 900 }, true],
  ["対象が html でも閉じない", { pressed: 100, handled: 100, target: "html" }, true],
])("背面を押した時刻: %s", async (_, { pressed, handled, target = "dialog" }, expected) => {
  mount(Corner);
  await expect.element(page.getByRole("button", { name: "開く" })).toBeVisible();
  const openedAt = performance.now();
  const now = vi.spyOn(performance, "now").mockReturnValue(openedAt);
  await open();
  now.mockReturnValue(openedAt + handled);
  const press = new PointerEvent("pointerdown", { bubbles: true });
  Object.defineProperty(press, "timeStamp", { value: openedAt + pressed });
  document.querySelector(target).dispatchEvent(press);
  requestClose();
  now.mockRestore();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  expect(isOpen()).toBe(expected);
});

/** ボタンのない場所 */
const empty = { x: 1200, y: 450 };
const mouse = (type) =>
  cdp().send("Input.dispatchMouseEvent", { type, ...empty, button: "left", clickCount: 1 });

// 2c0ec96: 押してから離すまでの間に開くと、離したときに閉じた
test("マウスで押している間に開いても、離したときに閉じない", async () => {
  mount(Corner);
  await expect.element(page.getByRole("button", { name: "開く" })).toBeVisible();
  await mouse("mousePressed");
  await open();
  await mouse("mouseReleased");
  expect(isOpen()).toBe(true);
});

test("押した操作が取り消されたあとは、「戻る」の 1 回目で閉じる", async () => {
  mount(Corner);
  await expect.element(page.getByRole("button", { name: "開く" })).toBeVisible();
  dispatchEvent(new PointerEvent("pointerdown"));
  await open();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  dispatchEvent(new PointerEvent("pointercancel"));
  // 指の場合、取り消しは離した少しあとに届くので、0.5 秒待って忘れる
  vi.advanceTimersByTime(500);
  vi.useRealTimers();
  requestClose();
  await expect.poll(isOpen).toBe(false);
});

test("指の長押しで開いても、離したときに閉じない", async () => {
  mount(Corner);
  await expect.element(page.getByRole("button", { name: "開く" })).toBeVisible();
  const longPress = new Promise((resolve) =>
    addEventListener("contextmenu", resolve, { once: true }),
  );
  const lift = await putFinger(empty.x, empty.y);
  await longPress;
  await open();
  await lift();
  expect(isOpen()).toBe(true);
});

test("押したあとで初めて描いた Dialog も、離したときに閉じない", async () => {
  await mouse("mousePressed");
  mount(AlreadyOpen);
  await expect.poll(isOpen).toBe(true);
  await mouse("mouseReleased");
  expect(isOpen()).toBe(true);
});
