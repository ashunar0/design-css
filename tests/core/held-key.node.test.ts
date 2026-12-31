import { expect, test, vi } from "vitest";
import { pressOnce } from "../../packages/core/src/lib/held-key";

test("Enter の長押しだけを止め、使う側の onKeyDown は毎回呼ぶ", () => {
  const onKeyDown = vi.fn();
  const press = (key: string, repeat: boolean) => {
    const preventDefault = vi.fn();
    pressOnce(onKeyDown)({ key, repeat, preventDefault });
    return preventDefault.mock.calls.length > 0;
  };
  expect(press("Enter", false)).toBe(false);
  expect(press("Enter", true)).toBe(true);
  expect(press("ArrowDown", true)).toBe(false);
  expect(onKeyDown).toHaveBeenCalledTimes(3);
});
