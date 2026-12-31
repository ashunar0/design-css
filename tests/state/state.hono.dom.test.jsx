// Hono 版の signal の土台（packages/hono/src/lib/state.ts）
import { mount } from "#lib";
import { signal } from "hono/jsx/signal";
import { describe, expect, test } from "vitest";
import { Dynamic, useControllable, useWatch } from "../../packages/hono/src/lib/state";

const text = () => document.body.textContent;

test("Dynamic は、文字が変わっても、外側を描き直さない", async () => {
  const count = signal(1);
  const Outer = () => (
    <p>
      <Dynamic>{() => `${count.value} 件`}</Dynamic>
    </p>
  );
  mount(Outer);
  await expect.poll(text).toBe("1 件");
  window.renderNames = [];
  count.value = 2;
  await expect.poll(text).toBe("2 件");
  expect(window.renderNames).toEqual([]);
});

test("useWatch は、変わる前と外すときに、前の後始末を呼ぶ", async () => {
  const value = signal("a");
  const isShown = signal(true);
  const log = [];
  const Watcher = () => {
    useWatch(
      () => value.value,
      (now) => {
        log.push(`開始 ${now}`);
        return () => log.push(`終了 ${now}`);
      },
    );
    return <p>{value}</p>;
  };
  mount(() => <div>{isShown.value && <Watcher />}</div>);
  await expect.poll(() => log).toEqual(["開始 a"]);
  value.value = "b";
  await expect.poll(() => log).toEqual(["開始 a", "終了 a", "開始 b"]);
  isShown.value = false;
  await expect.poll(() => log).toEqual(["開始 a", "終了 a", "開始 b", "終了 b"]);
});

describe("useControllable", () => {
  test.each([
    ["使う側が持つ値は、断ると変わらない", signal("a"), "a"],
    ["undefined なら、コンポーネントが持つ", undefined, "b"],
  ])("%s", async (_, value, expected) => {
    const calls = [];
    const Field = () => {
      const [get, set] = useControllable(value, "a", (next) => calls.push(next));
      return (
        <button type="button" onClick={() => set("b")}>
          <Dynamic>{get}</Dynamic>
        </button>
      );
    };
    mount(Field);
    await expect.poll(text).toBe("a");
    document.querySelector("button").click();
    await expect.poll(() => [text(), calls]).toEqual([expected, ["b"]]);
  });
});
