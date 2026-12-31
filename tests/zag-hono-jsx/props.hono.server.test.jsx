// zag-hono-jsx の、props の変換と、サーバーの HTML
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";
import { mergeProps, normalizeProps } from "../../packages/zag-hono-jsx/src";
import { parse } from "../html/parse";
import { Preselected } from "./select-scenes";

test("Zag.js の props を Hono の属性に変換し、使う側の props と合わせる", () => {
  expect(
    normalizeProps.element({
      tabIndex: 0,
      readOnly: false,
      defaultValue: "x",
      "aria-expanded": false,
      "data-open": "",
    }),
  ).toEqual({ tabindex: 0, value: "x", "aria-expanded": "false", "data-open": "" });

  const log = [];
  const merged = mergeProps(
    { class: "a", id: "1", onClick: () => log.push("Zag.js") },
    { class: signal("b"), id: undefined, onClick: () => log.push("使う側") },
  );
  merged.onClick();
  expect([merged.class, merged.id, log]).toEqual(["a b", "1", ["使う側", "Zag.js"]]);
});

test("サーバーの HTML に、最初の値と属性が入る", () => {
  expect(typeof document).toBe("undefined");
  const body = parse(Preselected);
  const button = body.querySelector("button");
  expect([button.textContent, button.getAttribute("aria-expanded")]).toEqual(["大阪", "false"]);
  expect(body.querySelector('[aria-selected="true"]').textContent).toBe("大阪");
});
