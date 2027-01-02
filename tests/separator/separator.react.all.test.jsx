// Separator の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/menu.css";
import "@design-css/styles/separator.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { Lines } from "./scenes";

const lines = (root) => [...root.querySelectorAll('[data-scope="separator"]')];

test("横は幅いっぱい、縦は並んだ行の高さまで伸びる。余白はない", async () => {
  const root = mount(Lines);
  await expect.poll(() => lines(root).length).toBe(4);
  const [horizontal, , vertical] = lines(root);
  expect([horizontal.offsetWidth, horizontal.offsetHeight]).toEqual([300, 1]);
  expect([vertical.offsetWidth, vertical.offsetHeight]).toEqual([1, 40]);
  expect([horizontal, vertical].map((e) => getComputedStyle(e).margin)).toEqual(["0px", "0px"]);
});

test("線の太さと色が、Menu の区切り線と同じ", async () => {
  const root = mount(() => (
    <div>
      <Lines />
      <hr data-scope="menu" data-part="separator" />
    </div>
  ));
  await expect.poll(() => lines(root).length).toBe(4);
  const border = (e, side) => getComputedStyle(e)[`border${side}`];
  const menu = border(root.querySelector("hr"), "Top");
  expect(menu).toMatch(/^1px solid/);
  expect(border(lines(root)[0], "Top")).toBe(menu);
  expect(border(lines(root)[2], "Left")).toBe(menu);
});
