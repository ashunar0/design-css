// Hono 版だけの確認。signal をそのまま渡したとき、コンポーネントを描き直さない
import { mount } from "#lib";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";
import { Sample } from "./scenes";

/** 選択中のタブと、hidden の付いていない中身 */
const state = () => [
  document.querySelector('[aria-selected="true"]')?.textContent,
  [...document.querySelectorAll('[role="tabpanel"]:not([hidden])')].map((e) => e.textContent),
];

test("value に signal を渡すと、描き直さずに反映する", async () => {
  const value = signal("basic");
  mount(() => (
    <Sample
      label="signal"
      value={value}
      onValueChange={(details) => (value.value = details.value)}
    />
  ));
  await expect.poll(state).toEqual(["基本情報", ["基本情報の中身"]]);
  expect(window.renderNames).toContain("Sample");
  window.renderNames = [];

  value.value = "memo";
  await expect.poll(state).toEqual(["メモ", ["メモの中身"]]);
  document.querySelector('[data-value="invoice"]').click();
  await expect.poll(state).toEqual(["請求書", ["請求書の中身"]]);
  expect(value.value).toBe("invoice");
  expect(window.renderNames).toEqual([]);
});
