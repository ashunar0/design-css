// 入力した文字の読み取りと、今日の日付。DOM を使わないので、Node.js だけで動かす
import { afterEach, expect, test, vi } from "vitest";
import { formatDate, parseDate, today } from "../../packages/core/src/date-picker/parse-date";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test.each([
  ["2026/11/05", "2026/11/05"],
  ["2026-11-06", "2026/11/06"],
  ["20261107", "2026/11/07"],
  ["2026/1/8", "2026/01/08"],
  ["2026年11月9日", "2026/11/09"],
  ["２０２６／１１／１０", "2026/11/10"],
  ["２０２６ー１１ー１１", "2026/11/11"],
  ["２０２６１１１２", "2026/11/12"],
  [" 2026/11/13 ", "2026/11/13"],
  ["12/28", "2026/12/28"],
  ["１／５", "2026/01/05"],
  ["2028/2/29", "2028/02/29"],
])("「%s」を %s と読み取る", (text, expected) => {
  vi.setSystemTime("2026-06-15T00:00:00Z");
  expect(formatDate(parseDate(text))).toBe(expected);
});

test.each([
  "あした",
  "2026/13/01",
  "2026/02/29",
  "2026/2/30",
  "26/12/28",
  "20261",
  "1228",
  "2026/12",
  "20266/12/28",
  "0026/12/28",
  "0/0",
  "/",
])("「%s」は日付として読み取らない", (text) => {
  expect(parseDate(text)).toBeUndefined();
});

test.each([
  ["Asia/Tokyo", "2026-12-31T15:30:00Z", "2027-01-01"], // 日本の 1 月 1 日 0:30。UTC では前の年
  ["America/Los_Angeles", "2027-01-01T03:00:00Z", "2026-12-31"],
  ["Pacific/Kiritimati", "2026-12-28T11:00:00Z", "2026-12-29"], // UTC+14
  ["Pacific/Pago_Pago", "2026-12-29T10:00:00Z", "2026-12-28"], // UTC-11
  ["America/Santiago", "2026-09-06T12:00:00Z", "2026-09-06"], // 夏時間の開始で 0:00 がない日
])("%s では、端末の時計での日付を今日とし、省いた年を補う", (timeZone, now, expected) => {
  vi.stubEnv("TZ", timeZone);
  vi.setSystemTime(now);
  expect(today()).toBe(expected);
  expect(parseDate("3/1")).toBe(`${expected.slice(0, 4)}-03-01`);
});
