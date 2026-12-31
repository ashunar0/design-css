// tests/lib/device.js の設定が反映され、次のテストに残らないことの確認。コンポーネントは使わない
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { emulateMedia, emulateTouch, putFinger, setClock } from "../lib/device.js";

const matches = (...queries) => queries.map((query) => matchMedia(query).matches);
const media = () => matches("(forced-colors: active)", "(prefers-reduced-motion: reduce)");
const touch = () => matches("(pointer: coarse)", "(hover: none)");
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
// マウスのない環境（GitHub Actions など）では、(hover: none) が最初から true になる
const original = { touch: touch(), zone: zone(), year: new Date().getFullYear() };

test("端末の設定を変える", async () => {
  await emulateMedia({ "forced-colors": "active", "prefers-reduced-motion": "reduce" });
  await emulateTouch();
  await setClock("Pacific/Honolulu", "2031-01-01T00:30:00+09:00");
  await expect.poll(media).toEqual([true, true]);
  await expect.poll(touch).toEqual([true, true]);
  expect(zone()).toBe("Pacific/Honolulu");
  expect([new Date().getFullYear(), new Date().getDate()]).toEqual([2030, 31]);
});

test("前のテストの設定が残らない", async () => {
  await expect.poll(media).toEqual([false, false]);
  await expect
    .poll(() => ({ touch: touch(), zone: zone(), year: new Date().getFullYear() }))
    .toEqual(original);
});

test("狭い画面でも、指を置いた場所に届く", async () => {
  await page.viewport(390, 844);
  document.body.innerHTML = '<button style="position: fixed; right: 0; bottom: 0">押す</button>';
  const button = document.querySelector("button");
  const events = [];
  for (const type of ["pointerdown", "pointerup", "click"])
    button.addEventListener(type, (event) => events.push([type, event.pointerType]));
  const { x, y } = button.getBoundingClientRect();
  const lift = await putFinger(x + 5, y + 5);
  await expect.poll(() => events).toEqual([["pointerdown", "touch"]]);
  await lift();
  await expect
    .poll(() => events.slice(1))
    .toEqual([
      ["pointerup", "touch"],
      ["click", "touch"],
    ]);
});
