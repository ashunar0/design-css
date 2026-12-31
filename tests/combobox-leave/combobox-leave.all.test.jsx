import "@design-css/styles/combobox.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, server, userEvent } from "vitest/browser";
import { Controlled } from "./scenes";

// Option+Tab で移るのは、macOS の Safari と Chromium だけ
const movesByOptionTab = server.platform === "darwin" && server.browser !== "firefox";

// Safari で、入力した文字が消えて元の値に戻った
test.runIf(movesByOptionTab)("文字を入力して Option+Tab で離れると、候補を選択する", async () => {
  mount(Controlled);
  const input = page.getByRole("combobox", { name: "担当者" });
  await input.fill("すずき");
  await expect
    .element(page.getByRole("option", { name: "鈴木" }))
    .toHaveAttribute("data-highlighted");
  await userEvent.keyboard("{Alt>}{Tab}{/Alt}");
  await expect.element(input).not.toHaveFocus();
  await expect.element(input).toHaveAttribute("aria-expanded", "false");
  await expect.element(input).toHaveValue("鈴木");
});
