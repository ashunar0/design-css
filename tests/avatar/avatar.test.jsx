// Avatar の画像の読み込み
import "@design-css/styles/avatar.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Changing } from "./scenes";

/** 表示している文字と、画像の色 */
const state = () => {
  const avatar = page.getByTestId("avatar").query();
  const image = avatar?.querySelector("img");
  return [avatar?.textContent, image?.naturalWidth ? image.src.match(/red|blue/)?.[0] : null];
};
const change = (name) => page.getByRole("button", { name }).click();

test("画像を読み込むと文字を消し、読み込めないか、なくなると、文字に戻す", async () => {
  mount(Changing);
  await expect.poll(state).toEqual(["", "red"]);
  await change("青い画像");
  await expect.poll(state).toEqual(["", "blue"]);
  await change("壊れた画像");
  await expect.poll(state).toEqual(["佐", null]);
  await change("青い画像");
  await expect.poll(state).toEqual(["", "blue"]);
  await change("画像なし");
  await expect.poll(state).toEqual(["佐", null]);
});
