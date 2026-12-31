// 選択中のタブと、見えている中身を調べる
import { page } from "vitest/browser";

export const tab = (name) => page.getByRole("tab", { name });
export const state = () => [
  document.querySelector('[aria-selected="true"]')?.textContent,
  [...document.querySelectorAll('[role="tabpanel"]')]
    .filter((e) => e.checkVisibility())
    .map((e) => e.textContent),
];
export const on = (name) => [name, [`${name}の中身`]];
