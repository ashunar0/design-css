// hono-stack-page のアイランドの起動と同じ。サーバーで描いた HTML を引き継がず、描き直す
import { createElement, render } from "hono/jsx/dom";
import Island from "./island";

declare global {
  interface Window {
    /** JS が届く前の操作を確かめるため、検査から呼ぶ */
    start: () => void;
  }
}
window.start = () =>
  render(
    createElement(Island as never, { name: "議事録" }) as never,
    document.querySelector<HTMLElement>("#root")!,
  );
