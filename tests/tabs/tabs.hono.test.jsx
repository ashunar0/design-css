// Hono 版だけの確認。signal をそのまま渡したとき、コンポーネントを描き直さない
import { mount } from "#lib";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Sample } from "./scenes";

test("value に signal を渡すと、描き直さずに反映する", async () => {
  const value = signal("basic");
  mount(() => (
    <Sample
      label="signal"
      value={value}
      onValueChange={(details) => (value.value = details.value)}
    />
  ));
  const selected = page.getByRole("tab", { selected: true });
  await expect.element(selected).toHaveTextContent("基本情報");
  expect(window.renderNames).toContain("Sample");
  window.renderNames = [];

  value.value = "memo";
  await expect.element(selected).toHaveTextContent("メモ");
  await expect.element(page.getByText("メモの中身")).toBeVisible();
  await selected.click();
  await userEvent.keyboard("{Home}");
  await expect.element(selected).toHaveTextContent("基本情報");
  expect(value.value).toBe("basic");
  expect(window.renderNames).toEqual([]);
});
