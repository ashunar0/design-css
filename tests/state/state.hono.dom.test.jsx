// 状態の土台のうち、signal を使う Hono 版だけの動き（packages/hono/src/lib/）
import { mount } from "#lib";
import { Dynamic, useComputedList, useControllable, useWatch } from "#state";
import { Part } from "#zag";
import { computed, signal } from "hono/jsx/signal";
import { expect, test } from "vitest";

const text = () => document.querySelector("output").textContent;
const press = () => document.querySelector("button").click();

test("Dynamic は、文字が変わっても、外側を描き直さない", async () => {
  const count = signal(1);
  mount(function Outer() {
    return (
      <output>
        <Dynamic>{() => `${count.value} 件`}</Dynamic>
      </output>
    );
  });
  expect(text()).toBe("1 件");
  window.renderNames = [];
  count.value = 2;
  await expect.poll(text).toBe("2 件");
  expect(window.renderNames).toEqual([]);
});

test("Dynamic は、文字と要素のどちらにも変わる", async () => {
  const name = signal("");
  const content = () => document.querySelector("output").innerHTML;
  mount(() => (
    <output>
      <Dynamic>{() => (name.value === "" ? "なし" : <b>{name.value}</b>)}</Dynamic>
    </output>
  ));
  expect(content()).toBe("なし");
  name.value = "佐藤";
  await expect.poll(content).toBe("<b>佐藤</b>");
  name.value = "";
  await expect.poll(content).toBe("なし");
});

test("useControllable に signal を渡すと、描き直さずに従い、断ると変わらない", async () => {
  const value = signal("渡した値");
  const calls = [];
  function Field() {
    const [get, set] = useControllable(value, "最初", (next) => calls.push(next));
    return (
      <div>
        <output>
          <Dynamic>{get}</Dynamic>
        </output>
        <button type="button" onClick={() => set("変更")}>
          変更する
        </button>
      </div>
    );
  }
  mount(Field);
  expect(text()).toBe("渡した値");
  window.renderNames = [];
  value.value = "外から";
  await expect.poll(text).toBe("外から");
  press();
  // 断ったあとの更新まで待ち、途中で "変更" にならないことを確認する
  value.value = "次の値";
  await expect.poll(text).toBe("次の値");
  expect([calls, window.renderNames]).toEqual([["変更"], []]);
});

test("useComputedList は、中身が同じ配列なら、変わっていないと見なす", async () => {
  const source = signal({ names: ["a", "b"] });
  const log = [];
  mount(function List() {
    useWatch(
      useComputedList(() => [...source.value.names]),
      (names) => void log.push(names.join()),
    );
    return null;
  });
  await expect.poll(() => log).toEqual(["a,b"]);
  source.value = { names: ["a", "b"] };
  source.value = { names: ["a", "b"], isNew: true };
  await Promise.resolve();
  source.value = { names: ["b"] };
  await expect.poll(() => log).toEqual(["a,b", "b"]);
});

test("Part に signal の属性を渡すと、描き直さずに、属性だけを書き換える", async () => {
  const label = signal("前");
  const isOpen = signal(false);
  const zag = computed(() => ({ "aria-expanded": String(isOpen.value) }));
  mount(() => (
    <Part as="button" type="button" zag={() => zag.value} aria-label={label}>
      開く
    </Part>
  ));
  const attributes = () =>
    ["aria-label", "aria-expanded"].map((name) =>
      document.querySelector("button").getAttribute(name),
    );
  await expect.poll(attributes).toEqual(["前", "false"]);
  window.renderNames = [];
  label.value = "後";
  isOpen.value = true;
  await expect.poll(attributes).toEqual(["後", "true"]);
  expect(window.renderNames).toEqual([]);
});
