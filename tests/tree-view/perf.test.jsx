// 数百件でも、移動と開閉が遅くならないことを確かめる
import { mount } from "#lib";
import { expect, test } from "vitest";
import { Large } from "./scenes";

test("520 件のツリーで、移動と開閉が遅くならない", async () => {
  mount(Large);
  await expect.poll(() => document.querySelectorAll('[role="treeitem"]').length).toBe(520);
  const measure = async (run, done) => {
    const from = performance.now();
    run();
    await expect.poll(done, { interval: 1 }).toBe(true);
    return performance.now() - from;
  };
  const rows = [...document.querySelectorAll('[role="treeitem"]')];
  const move = [];
  const toggle = [];
  rows[0].focus();
  for (let index = 0; index < 10; index++) {
    const next = rows[index + 1];
    move.push(
      await measure(
        () =>
          document.activeElement.dispatchEvent(
            new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
          ),
        () => document.activeElement === next && next.tabIndex === 0,
      ),
    );
  }
  for (let index = 0; index < 6; index++) {
    const before = rows[0].getAttribute("aria-expanded");
    toggle.push(
      await measure(
        () => rows[0].click(),
        () => rows[0].getAttribute("aria-expanded") !== before,
      ),
    );
  }
  const median = (list) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
  // 手元では 10〜20ms。ほかのテストと同時に動かしても超えない、ゆるい上限にする
  expect(median(move)).toBeLessThan(100);
  expect(median(toggle)).toBeLessThan(100);
});
