// 動きを減らす設定と、ハイコントラスト表示
import "../../designs/hisui.css";
import "@design-css/styles/skeleton.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { emulateMedia } from "../lib/device.js";
import { Shapes } from "./scenes";

test("動きを減らす設定では、アニメーションを止める", async () => {
  const root = mount(Shapes);
  await expect.poll(() => root.querySelectorAll("span").length).toBe(2);
  const running = () => root.getAnimations({ subtree: true }).length;
  expect(running()).toBe(2);
  await emulateMedia({ "prefers-reduced-motion": "reduce" });
  await expect.poll(running).toBe(0);
});

test("ハイコントラスト表示でも、面が見える", async () => {
  await emulateMedia({ "forced-colors": "active" });
  const root = mount(() => (
    <div>
      <i style={{ backgroundColor: "Canvas", color: "GrayText" }} />
      <Shapes />
    </div>
  ));
  await expect.poll(() => root.querySelectorAll("span").length).toBe(2);
  const [shape, line] = root.querySelectorAll("span");
  const { backgroundColor: canvas, color: gray } = getComputedStyle(root.querySelector("i"));
  expect(gray).not.toBe(canvas);
  expect(getComputedStyle(shape).backgroundColor).toBe(gray);
  expect(getComputedStyle(line, "::before").backgroundColor).toBe(gray);
});
