// 操作の途中の HTML を、React 版と Hono 版で比べる。#root の外に描く部品や、開いた一覧で使う。
// 2 つは別々に動くので、先に届いた方を覚えておき、後から届いた方と比べる
import { difference } from "./html.mjs";

export const compareHtml = (engine, equal) => {
  const { found } = compareHtml;
  return (title, html) => {
    const key = `${engine} ${title}`;
    if (found.has(key))
      equal(
        `${title}: React 版と Hono 版で、同じ HTML になる`,
        difference(found.get(key), html),
        [],
      );
    else found.set(key, html);
  };
};
compareHtml.found = new Map();
