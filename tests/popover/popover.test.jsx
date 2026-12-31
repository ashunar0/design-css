// Popover の細かい条件
import "@design-css/styles/popover.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Basic, Refused } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const content = () => document.querySelector("dialog:popover-open");

test("閉じるのを断ると、開いたままになる", async () => {
  mount(Refused);
  await button("条件").click();
  await expect.element(button("中断")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("status")).toHaveTextContent("1");
  await expect.poll(content).not.toBeNull();
  await button("中断").click();
  await expect.poll(content).toBeNull();
});

test("ボタンの下に、左端をそろえて表示する", async () => {
  mount(Basic);
  await button("条件").click();
  await expect
    .poll(() => {
      const [a, b] = [button("条件").element(), content()].map((e) => e.getBoundingClientRect());
      return [Math.round(b.left - a.left), Math.round(b.top - a.bottom)];
    })
    .toEqual([0, 8]);
});
