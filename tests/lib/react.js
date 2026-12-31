import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot, hydrateRoot } from "react-dom/client";
import { onTestFinished } from "vitest";

/** @param html サーバーの HTML。渡すと、そこから動き始める */
export function mount(Scene, html) {
  const element = document.body.appendChild(document.createElement("div"));
  if (html) element.innerHTML = html;
  const root = html ? hydrateRoot(element, createElement(Scene)) : createRoot(element);
  // Hono と同じく、戻る前に描く。「まだ表示しない」の確認が、描く前に通るのを防ぐ
  if (!html) flushSync(() => root.render(createElement(Scene)));
  onTestFinished(() => root.unmount());
  return element;
}
