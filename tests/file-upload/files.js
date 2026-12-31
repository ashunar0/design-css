// ファイルの選択と、一覧の読み取り
import { page, userEvent } from "vitest/browser";

export const file = (name, { size = 10, type = "application/pdf" } = {}) =>
  new File([new Uint8Array(size)], name, { type, lastModified: 1 });

export const input = () => document.querySelector('input[type="file"]');
export const upload = (...files) => userEvent.upload(page.getByLabelText("領収書"), files);

const texts = (selector) => [...document.querySelectorAll(selector)].map((e) => e.textContent);
export const names = (type) => texts(`[data-type="${type}"] [data-part="item-name"]`);
export const details = (type) => texts(`[data-type="${type}"] [data-part="item-size-text"]`);
/** 受け付けた一覧、受け付けなかった一覧、送信される中身 */
export const state = () => [
  names("accepted"),
  names("rejected"),
  [...input().files].map((f) => f.name),
];
