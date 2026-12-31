// localStorage と sessionStorage への保存。どちらも差し替える
import { afterEach, expect, test, vi } from "vitest";
import { readStorage, writeStorage } from "../../packages/core/src/functions/storage";

afterEach(() => void vi.unstubAllGlobals());

const LIMIT = 10;
/** LIMIT 文字まで保存できる場所 */
function createArea() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    removeItem: (key) => void values.delete(key),
    setItem(key, value) {
      if (value.length > LIMIT) throw new DOMException("容量の上限", "QuotaExceededError");
      values.set(key, value);
    },
  };
}

test("保存し、null を渡すと削除する。local と session は混ざらない", () => {
  vi.stubGlobal("localStorage", createArea());
  vi.stubGlobal("sessionStorage", createArea());
  const read = () => [readStorage("local", "a"), readStorage("session", "a")];
  expect(read()).toEqual([null, null]);
  expect([writeStorage("local", "a", "1"), writeStorage("session", "a", "")]).toEqual([true, true]);
  expect(read()).toEqual(["1", ""]);
  expect(writeStorage("local", "a", null)).toBe(true);
  expect(read()).toEqual([null, ""]);
});

test("容量を超えた場合と、保存が禁止された環境では、例外にせず false と null を返す", () => {
  vi.stubGlobal("localStorage", createArea());
  writeStorage("local", "a", "前の値");
  expect(writeStorage("local", "a", "x".repeat(LIMIT + 1))).toBe(false);
  expect(readStorage("local", "a")).toBe("前の値");

  // ブラウザの設定で禁止されていると、参照しただけで例外になる
  vi.stubGlobal("sessionStorage", undefined);
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get() {
      throw new DOMException("禁止", "SecurityError");
    },
  });
  expect([
    readStorage("session", "a"),
    writeStorage("session", "a", "1"),
    writeStorage("session", "a", null),
  ]).toEqual([null, false, false]);
});
