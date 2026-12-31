// コピーの結果の表示。クリップボードとタイマーを差し替える
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createCopy } from "../../packages/core/src/functions/copy";

const TIMEOUT = 1000;
let states;
let copy;
let writeText;
/** 取得を待ってから書き込んだ文字 */
let loaded;
beforeEach(() => {
  vi.useFakeTimers();
  writeText = vi.fn(async () => {});
  // 取得を待ってから書き込む場合は、write に Promise の入った ClipboardItem を渡す
  const write = async ([{ data }]) => {
    loaded = await (await data["text/plain"]).text();
  };
  vi.stubGlobal("navigator", { clipboard: { writeText, write } });
  vi.stubGlobal(
    "ClipboardItem",
    class {
      constructor(data) {
        this.data = data;
      }
    },
  );
  states = [];
  copy = createCopy((state) => states.push(state), TIMEOUT).copy;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const pass = (ms) => vi.advanceTimersByTimeAsync(ms);
/** ms 後に終わる処理 */
const later = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

test("コピーできたことを伝え、決めた時間が経つと戻す", async () => {
  expect(await copy("文字列")).toBe(true);
  expect(writeText).toHaveBeenCalledWith("文字列");
  await pass(TIMEOUT - 1);
  expect(states).toEqual(["copied"]);
  await pass(1);
  expect(states).toEqual(["copied", "idle"]);
});

test("続けて押すと、最後に押してから数え直す", async () => {
  await copy("1");
  await pass(TIMEOUT / 2);
  await copy("2");
  await pass(TIMEOUT - 1);
  expect(states).toEqual(["copied", "copied"]);
  await pass(1);
  expect(states).toEqual(["copied", "copied", "idle"]);
});

// 4e29007: コピーの直後にもう一度押すと、書き込みを待つ間に「コピーしました」が一瞬消えた
test("書き込みを待つ間は前の表示を残し、取得が長引いたら戻す", async () => {
  await copy("1");
  await pass(700);
  writeText.mockImplementation(() => later(500));
  void copy("2");
  await pass(500);
  expect(states).toEqual(["copied", "copied"]);

  // 前の「コピーしました」が残り続けると、新しいコピーが済んだと誤解される
  void copy(new Promise(() => {}));
  await pass(TIMEOUT);
  expect(states).toEqual(["copied", "copied", "idle"]);
});

test("前のコピーの結果が遅れて届いても、表示しない", async () => {
  writeText.mockImplementationOnce(() => later(300).then(() => Promise.reject(new Error("拒否"))));
  const first = copy("1");
  expect(await copy("2")).toBe(true);
  await pass(300);
  expect(await first).toBe(false);
  expect(states).toEqual(["copied"]);
});

test("拒否された場合、取得に失敗した場合、クリップボードを使えない場合は、失敗を伝える", async () => {
  writeText.mockRejectedValueOnce(new Error("拒否"));
  expect(await copy("文字列")).toBe(false);
  expect(await copy(Promise.reject(new Error("取得できない")))).toBe(false);
  expect(await copy(Promise.resolve("取得した文字列"))).toBe(true);
  expect(loaded).toBe("取得した文字列");
  vi.stubGlobal("navigator", {});
  expect(await copy("文字列")).toBe(false);
  expect(states).toEqual(["failed", "failed", "copied", "failed"]);
});
