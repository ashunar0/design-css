// zag-hono-jsx の、属性の書き換え。style の文字列は happy-dom だと本物と違うので、ブラウザで確認する
import { mount } from "#lib";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";
import { useSpreadProps } from "../../packages/zag-hono-jsx/src";

test("変わった属性だけを書き換え、ほかの処理が書いた class と style を残す", async () => {
  const props = signal({
    class: "a b",
    hidden: true,
    title: "前",
    style: { minWidth: 10, opacity: 0.5, color: "red" },
  });
  let renders = 0;
  const root = mount(() => {
    renders++;
    return <p {...useSpreadProps(() => props.value)} />;
  });
  const element = root.querySelector("p");
  expect(element.style.cssText).toBe("min-width: 10px; opacity: 0.5; color: red;");
  element.style.setProperty("--x", "5px");
  element.classList.add("other");

  props.value = { class: "b c", hidden: false, style: { minWidth: 20, opacity: 0.5 } };
  await expect.poll(() => element.className).toBe("other b c");
  expect(element.hidden).toBe(false);
  expect(element.title).toBe("");
  expect(element.style.cssText).toBe("min-width: 20px; opacity: 0.5; --x: 5px;");
  expect(renders).toBe(1);
});
