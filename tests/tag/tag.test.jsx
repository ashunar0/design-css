// Tag を外したあとのフォーカスの、細かい条件
import "@design-css/styles/tag.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Waiting, Whole, WithoutTarget } from "./scenes";

const remove = (name) => page.getByRole("button", { name: `${name}を外す` });
const press = async (name) => {
  (await remove(name).findElement()).focus();
  await userEvent.keyboard("{Enter}");
};
const reply = () => dispatchEvent(new Event("reply"));

test("すぐに消えない場合は、消えてから移す。その間に移したフォーカスは動かさない", async () => {
  mount(Waiting);
  await press("下書き");
  await expect.element(remove("下書き")).toHaveFocus();
  reply();
  await expect.element(remove("承認待ち")).toHaveFocus();

  await userEvent.keyboard("{Enter}");
  const other = page.getByRole("button", { name: "元に戻す" });
  other.element().focus();
  reply();
  await expect.element(remove("承認待ち")).not.toBeInTheDocument();
  await expect.element(other).toHaveFocus();
});

test("最後の 1 つを外すと、Group か、指定した要素に移す", async () => {
  mount(WithoutTarget);
  for (const name of ["下書き", "承認待ち", "差し戻し"]) {
    await press(name);
    await expect.element(remove(name)).not.toBeInTheDocument();
  }
  await expect.element(page.getByRole("group")).toHaveFocus();

  document.body.replaceChildren();
  mount(Whole);
  await press("下書き");
  await expect.element(page.getByRole("heading")).toHaveFocus();
});
