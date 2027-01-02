// 文字の分割とタグの追加。DOM を使わないので、Node.js だけで動かす
import { expect, test } from "vitest";
import { addTags, describeAdded } from "../../packages/core/src/tags-input/tags";

test.each([
  ["経費", ["経費"]],
  [" 経費 ", ["経費"]],
  ["a,b、c，d", ["a", "b", "c", "d"]],
  ["a\r\nb\tc\n\n", ["a", "b", "c"]],
  ["株式会社 サンプル", ["株式会社 サンプル"]],
  ["、 ,", []],
])("「%s」を分ける", (text, tags) => {
  expect(addTags([], text).values).toEqual(tags);
});

test("重複は追加せず、上限を超えた分は残す", () => {
  const result = addTags(["a"], "a,b,b,c", 2);
  expect(result).toEqual({
    values: ["a", "b"],
    added: ["b"],
    duplicated: ["a", "b"],
    rest: ["c"],
  });
  expect(describeAdded(result)).toBe("「b」を追加しました。「a」「b」は追加済みです。");
});
