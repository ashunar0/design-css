import { expect, test } from "vitest";
import { isComposing } from "../../packages/core/src/functions/is-composing";

test.each([
  ["変換していない Enter", { isComposing: false, keyCode: 13 }, false],
  ["変換中の Enter", { isComposing: true, keyCode: 13 }, true],
  ["Safari で変換を確定する Enter", { isComposing: false, keyCode: 229 }, true],
])("%s を、ブラウザと React のイベントで判定する", (_, event, expected) => {
  expect(isComposing(event)).toBe(expected);
  expect(isComposing({ nativeEvent: event, keyCode: event.keyCode })).toBe(expected);
});
