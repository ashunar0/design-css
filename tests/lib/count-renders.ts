import type { Plugin } from "vite";

/** Hono が描いたコンポーネントの名前を window.renderNames に入れる。signal を渡したときに、描き直していないことを確認する */
export const countRenders: Plugin = {
  name: "count-renders",
  transform(code, id) {
    if (!id.includes("/hono/dist/jsx/dom/render.js")) return;
    const counted = code.replaceAll(
      "func.call(null, props)",
      "(COUNTED(func), func.call(null, props))",
    );
    if (counted === code) throw new Error("hono の描画の処理が変わったので、回数を数えられない");
    // Dynamic は、signal を読む場所だけを描き直すためのもの。Fragment と、Hono が用意している小文字の要素も数えない
    return `const COUNTED = ({ name }) => { if (/^[A-Z]/.test(name) && name !== "Dynamic" && name !== "Fragment") (globalThis.renderNames ??= []).push(name); };\n${counted}`;
  },
};
