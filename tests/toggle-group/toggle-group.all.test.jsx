// ToggleGroup の選択
import "@design-css/styles/toggle-group.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Controlled, Disabled, Multiple, Single } from "./scenes";

const pressed = () =>
  [...document.querySelectorAll('[aria-pressed="true"]')].map((e) => e.textContent).join();
const press = (name) => page.getByRole("button", { name }).click();

test("標準では 1 つだけがオンになり、もう一度押すとオフになる", async () => {
  mount(Single);
  await press("火");
  await expect.poll(pressed).toBe("火");
  await press("火");
  await expect.poll(pressed).toBe("");
});

test("multiple では、複数をオンにできる", async () => {
  mount(Multiple);
  await press("水");
  await expect.poll(pressed).toBe("月,水");
  await press("月");
  await expect.poll(pressed).toBe("水");
});

test("使う側が断った変更は、反映されない", async () => {
  mount(Controlled);
  await press("水");
  await press("月");
  await press("火");
  // 押した順に入る
  await expect.element(page.getByRole("status")).toHaveTextContent("水,月");
  await expect.poll(pressed).toBe("月,水");
});

test("グループと項目を、それぞれ無効にできる", async () => {
  mount(Disabled);
  const all = page.getByRole("group", { name: "全部" });
  await expect.element(all).toHaveAttribute("aria-disabled", "true");
  await expect.element(all.getByRole("button", { name: "火" })).toBeDisabled();
  await expect.element(page.getByRole("button", { name: "無効" })).toBeDisabled();
  await expect.element(page.getByRole("button", { name: "検索" })).toBeEnabled();
});
