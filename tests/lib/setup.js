// 画面に出たエラーと警告を、テストの失敗にする
import "@design-css/styles/base.css";
import { afterEach, beforeEach, expect, vi } from "vitest";

let spies = [];
beforeEach(() => {
  spies = ["error", "warn"].map((type) => vi.spyOn(console, type));
});
afterEach(() => {
  const problems = spies.flatMap((spy) => spy.mock.calls.map((call) => call.join(" ")));
  for (const spy of spies) spy.mockRestore();
  document.body.replaceChildren();
  expect(problems).toEqual([]);
});
