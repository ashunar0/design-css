// 二重送信の防止
import { beforeEach, expect, test, vi } from "vitest";
import { createSubmitGuard } from "../../packages/core/src/functions/submit-guard";

let pending;
let run;
beforeEach(() => {
  pending = [];
  run = createSubmitGuard((isPending) => pending.push(isPending));
});

test("処理が終わるまで、次の実行を受け付けない", async () => {
  const { promise, resolve } = Promise.withResolvers();
  const save = vi.fn(() => promise);
  const all = [run(save), run(save)];
  await Promise.resolve();
  void run(save);
  expect([save.mock.calls.length, pending]).toEqual([1, [true]]);
  resolve();
  await Promise.all(all);
  expect(pending).toEqual([true, false]);
  await run(save);
  expect(save).toHaveBeenCalledTimes(2);
});

test("失敗を呼んだ側に返し、次の実行を受け付ける", async () => {
  await expect(run(() => Promise.reject(new Error("保存できない")))).rejects.toThrow(
    "保存できない",
  );
  expect(pending).toEqual([true, false]);
  expect(await run(async () => "保存")).toBe("保存");
});

test("処理が始まる前の例外も、同じように返す", async () => {
  const fail = () => {
    throw new Error("同期の例外");
  };
  await expect(run(fail)).rejects.toThrow("同期の例外");
  expect(pending).toEqual([true, false]);
  expect(await run(() => "保存")).toBe("保存");
});

test("処理の結果を返す。受け付けなかった分は undefined を返す", async () => {
  expect(await Promise.all([run(async () => "1"), run(async () => "2")])).toEqual(["1", undefined]);
});
