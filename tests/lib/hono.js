import { createElement } from "hono/jsx";
import { render } from "hono/jsx/dom";
import { signal } from "hono/jsx/signal";
import { onTestFinished } from "vitest";

/** @param html サーバーの HTML。渡すと、そこから動き始める */
export function mount(Scene, html) {
  const element = document.body.appendChild(document.createElement("div"));
  if (html) element.innerHTML = html;
  // render(null) では、描いたコンポーネントの後始末が動かない
  const isShown = signal(true);
  const Page = () => (isShown.value ? createElement(Scene, {}) : null);
  render(createElement(Page, {}), element);
  onTestFinished(async () => {
    isShown.value = false;
    await new Promise((resolve) => setTimeout(resolve));
  });
  return element;
}
