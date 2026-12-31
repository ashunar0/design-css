import { createElement } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { onTestFinished } from "vitest";

/** @param html サーバーの HTML。渡すと、そこから動き始める */
export function mount(Scene, html) {
  const element = document.body.appendChild(document.createElement("div"));
  if (html) element.innerHTML = html;
  const root = html ? hydrateRoot(element, createElement(Scene)) : createRoot(element);
  if (!html) root.render(createElement(Scene));
  onTestFinished(() => root.unmount());
  return element;
}
