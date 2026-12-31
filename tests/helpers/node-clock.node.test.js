// tests/lib/node-clock.js の設定が反映され、次のテストに残らないことの確認
import { expect, test } from "vitest";
import { setClock } from "../lib/node-clock.js";

const now = () => [new Date().getFullYear(), new Date().getTimezoneOffset()];
const original = now();

test.each([
  ["Asia/Tokyo", [2031, -540]],
  ["Pacific/Honolulu", [2030, 600]],
])("%s の時計にする", (timezoneId, expected) => {
  setClock(timezoneId, "2031-01-01T00:30:00+09:00");
  expect(now()).toEqual(expected);
});

test("前のテストの設定が残らない", () => {
  expect(now()).toEqual(original);
});
