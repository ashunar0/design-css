// Progress の値が変わったときの属性
import { mount } from "#lib";
import { expect, test } from "vitest";
import { Changing } from "./scenes";

test("値が変わると、状態・読み上げの値・幅が変わり、渡した style も残る", async () => {
  const root = mount(Changing);
  const state = () => {
    const track = root.querySelector('[role="progressbar"]');
    const { width, color } = track?.firstElementChild.style ?? {};
    return [
      track?.parentElement.dataset.state,
      track?.getAttribute("aria-valuetext"),
      root.querySelector('[data-part="value-text"]')?.textContent,
      width,
      color,
    ];
  };
  const unknown = ["indeterminate", null, "", "", "red"];
  await expect.poll(state).toEqual(unknown);
  for (const expected of [
    ["loading", "75%", "75%", "75%", "red"],
    ["complete", "100%", "100%", "100%", "green"],
    unknown,
  ]) {
    root.querySelector("button").click();
    await expect.poll(state).toEqual(expected);
  }
});
