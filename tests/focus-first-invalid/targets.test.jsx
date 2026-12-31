// focusFirstInvalid の移動先
import { mount } from "#lib";
import { expect, test } from "vitest";
import { names, Steps } from "./scenes";

test("エラーのある最初の欄の、操作する要素に移る", async () => {
  mount(Steps);
  await expect.poll(() => document.querySelector("form")).not.toBeNull();
  const moves = [];
  document.querySelector("form").addEventListener("focusin", ({ target }) => {
    // RadioGroup は、囲む要素ではなく、中の選択肢に移る
    moves.push(target.type === "radio" ? "RadioGroup" : target.id);
  });
  for (const name of names) {
    document.querySelector("form > button").click();
    await expect.poll(() => moves.at(-1)).toBe(name);
  }
  // 前回のエラーが残っている欄には、移らない
  expect(moves).toEqual(names);
});
