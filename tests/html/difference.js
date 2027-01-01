// React 版と Hono 版の HTML の比較

/**
 * 要素と文字の一覧にする。次の違いは、表示にも動作にも影響しないので、そろえてから比べる
 * - 自動で付く id: 出てきた順の番号にする
 * - 属性の順番と、名前の大文字と小文字
 * - 中身のない style と、style の空白と、最後のセミコロン
 * - React だけが足す、画像を先に読み込むための <link>
 */
function tokens(html) {
  const ids = [];
  const numbered = (text) =>
    text.replace(/:r[0-9a-z]+:|_[Rr]_[0-9a-z]*_/g, (id) => {
      if (!ids.includes(id)) ids.push(id);
      return `#${ids.indexOf(id)}`;
    });
  const attribute = ([, name, value = ""]) => {
    const style = value.replace(/\s*([:;])\s*/g, "$1").replace(/;$/, "");
    return `${name.toLowerCase()}="${name === "style" ? style : value}"`;
  };
  return html
    .replace(/<!--.*?-->/g, "")
    .replace(/<link rel="preload" as="image"[^>]*>/g, "")
    .match(/<[^>]+>|[^<]+/g)
    .map((token) => {
      if (!token.startsWith("<")) return token;
      const attributes = [...token.matchAll(/\s([^\s=>/]+)(?:="([^"]*)")?/g)]
        .map(attribute)
        .filter((text) => text !== 'style=""');
      return `${token.match(/^<\/?[\w-]+/)[0]} ${numbered(attributes.sort().join(" "))}`.trim();
    });
}

/** 違う所の一覧。[React 版, Hono 版] */
export function difference(react, hono) {
  const [a, b] = [tokens(react), tokens(hono)];
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]]).filter(
    ([x, y]) => x !== y,
  );
}
