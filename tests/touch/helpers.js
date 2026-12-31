import { onTestFinished } from "vitest";

export const applyDesign = (css) => {
  const style = document.head.appendChild(document.createElement("style"));
  style.textContent = css;
  onTestFinished(() => style.remove());
};
export const all = (selector) => [...document.querySelectorAll(selector)];
export const nameOf = ({ dataset }) => [dataset.scope, dataset.part].join("/");

/** 入力欄と Select のボタン */
export const fields = () =>
  all(
    'input[data-scope]:not([type="hidden"]), textarea, [data-scope="select"][data-part="trigger"]',
  );
/** 文字が 16px 未満の欄 */
export const smallFields = () =>
  fields()
    .filter((field) => Number.parseFloat(getComputedStyle(field).fontSize) < 16)
    .map(nameOf);
