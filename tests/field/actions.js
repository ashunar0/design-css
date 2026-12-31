// フォームの部品のテストで使う、共通の操作
import { page, userEvent } from "vitest/browser";

export const button = (name) => page.getByRole("button", { name });
/** フォームが送信する値 */
export const values = () =>
  [...new FormData(document.querySelector("form"))].map((pair) => pair.join("=")).join("&");
export const openDialogs = () => document.querySelectorAll("dialog[open]").length;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
/**
 * 画面の左下の端を押す。Zag.js は、一覧を開いてから数フレームたつまで外側の操作を検知しないので、先に待つ
 */
export async function clickOutside() {
  for (let count = 0; count < 4; count++) await nextFrame();
  const position = { x: 2, y: innerHeight - 5 };
  await userEvent.click(document.documentElement, { position, force: true });
}
