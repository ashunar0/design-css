// コンソールのエラーと警告を、テストの失敗にする。すべての環境で使うので、document がないこともある。
// 警告を期待するテストは、内容を確認したあと、console.error.mockClear() で消す
import { afterEach, beforeEach, expect, vi } from "vitest";

const types = ["error", "warn"];
/** テストのファイルを読み込むときの出力。Vitest がテストの前に mock.calls を消すので、別に残し、最初のテストの失敗にする */
const whileLoading = [];
let isLoading = true;
for (const type of types) {
  const print = console[type];
  console[type] = vi.fn((...values) => {
    if (isLoading) whileLoading.push(values.join(" "));
    print(...values);
  });
}

beforeEach(() => {
  isLoading = false;
});
afterEach(() => {
  const calls = types.flatMap((type) => console[type].mock.calls);
  const problems = [...whileLoading.splice(0), ...calls.map((call) => call.join(" "))];
  globalThis.document?.body.replaceChildren();
  expect(problems).toEqual([]);
});
