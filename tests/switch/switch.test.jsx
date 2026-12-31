// Switch の表示を、使う側の値に合わせる処理。リセットは、同じ処理を使う Checkbox で確認する
import "@design-css/styles/switch.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Fixed } from "./scenes";

test("変更を断ったときと、読み取り専用のときは、変わらない", async () => {
  mount(Fixed);
  const control = (name) => page.getByRole("switch", { name });
  const state = () => [
    document.querySelector("output").textContent,
    control("断る").element().checked,
    control("読み取り専用").element().checked,
  ];
  await control("読み取り専用").click();
  for (const count of ["1", "2"]) {
    await control("断る").click();
    await expect.poll(state).toEqual([count, false, false]);
  }
});
