// Skeleton の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/skeleton.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { Loading, Shapes } from "./scenes";

const heights = (root) => [...root.querySelectorAll("h2, p")].map((e) => e.offsetHeight);

test("大きさと形を、使う側で指定できる", async () => {
  const root = mount(Shapes);
  await expect.poll(() => root.querySelectorAll("span").length).toBe(2);
  const [shape, line] = root.querySelectorAll("span");
  expect([shape.offsetWidth, shape.offsetHeight]).toEqual([40, 40]);
  expect(getComputedStyle(shape).borderRadius).toBe("50%");
  expect(line.offsetWidth).toBe(120);
});

test("text を置いた見出しと段落の高さが、読み込みの前後で変わらない", async () => {
  const loading = mount(Loading);
  await expect.poll(() => loading.querySelectorAll("span").length).toBe(2);
  const before = heights(loading);
  const loaded = mount(() => <Loading name="佐藤 花子" />);
  await expect.poll(() => loaded.textContent).toContain("佐藤");
  expect(before).toEqual(heights(loaded));
});
