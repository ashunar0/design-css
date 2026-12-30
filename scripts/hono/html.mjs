// React 版と Hono 版の HTML の比較

/**
 * 要素と文字の一覧にする。次の違いは、表示にも動作にも影響しないので、そろえてから比べる
 * - 自動で付く id: 出てきた順の番号にする
 * - 属性の名前の大文字と小文字: HTML では区別しない
 * - 中身のない style: Hono は、ブラウザで描くと style={undefined} でも style="" を付ける
 * - style の空白と、最後のセミコロン: サーバーは width:20%、ブラウザは width: 20%; と書く
 */
function tokens(html) {
  const ids = new Map();
  const id = (text) =>
    text.replace(
      /:r[0-9a-z]+:|_[Rr]_[0-9a-z]*_/g,
      (found) => `#${ids.get(found) ?? ids.set(found, ids.size + 1).size}`,
    );
  return html
    .replace(/<!--.*?-->/g, "")
    .match(/<[^>]+>|[^<]+/g)
    .map((token) => {
      if (!token.startsWith("<")) return token;
      const attributes = [...token.matchAll(/\s([^\s=>/]+)(?:="([^"]*)")?/g)]
        .map(
          ([, name, value = ""]) =>
            `${name.toLowerCase()}="${name === "style" ? value.replace(/\s*([:;])\s*/g, "$1").replace(/;$/, "") : value}"`,
        )
        .filter((attribute) => attribute !== 'style=""');
      return `${token.match(/^<\/?[\w-]+/)[0]} ${id(attributes.sort().join(" "))}`.trim();
    });
}
/** 違う所の一覧。[React 版, Hono 版] */
export const difference = (react, hono) => {
  const [a, b] = [tokens(react), tokens(hono)];
  return Array.from({ length: Math.max(a.length, b.length) }, (_, index) => [
    a[index],
    b[index],
  ]).filter(([x, y]) => x !== y);
};
