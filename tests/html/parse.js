// サーバーの HTML を、属性を調べられる形にする。グローバルの document は作らない
import { Window } from "happy-dom";
import { toHtml } from "#server";

export function parse(Scene) {
  const { document } = new Window();
  document.body.innerHTML = toHtml(Scene);
  return document.body;
}

/** Hono は、描くたびに id の番号が進む。書き方の違いだけを比べるため、番号をそろえる */
export const withoutIds = (Scene) => toHtml(Scene).replaceAll(/:r\w+:/g, "id");
