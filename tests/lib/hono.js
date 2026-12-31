import { createElement } from "hono/jsx";
import { render } from "hono/jsx/dom";
import { onTestFinished } from "vitest";

/** @param html サーバーの HTML。渡すと、そこから動き始める */
export function mount(Scene, html) {
  const element = document.body.appendChild(document.createElement("div"));
  if (html) element.innerHTML = html;
  render(createElement(Scene, {}), element);
  onTestFinished(() => render(null, element));
  return element;
}
