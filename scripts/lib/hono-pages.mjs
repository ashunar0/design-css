// 同じ見本を、React 版と Hono 版の部品で描くための Vite の設定
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { transformWithOxc } from "vite";

/** ほかの worktree は監視しない。理由は vite.config.ts に書いた */
const WORKTREES = fileURLToPath(new URL("../../.claude/worktrees/**", import.meta.url));

const LIBRARIES = {
  react: { jsx: "react", ui: "@design-css/react" },
  hono: { jsx: "hono/jsx", ui: "@design-css/hono" },
};

/** parts/tabs.jsx?react と parts/tabs.jsx?hono を、それぞれの部品と JSX で変換する */
const scenes = {
  name: "scenes",
  enforce: "pre",
  async load(id) {
    const [file, library] = id.split("?");
    if (!file.includes("/hono/parts/") || !LIBRARIES[library]) return;
    const { jsx, ui } = LIBRARIES[library];
    const source = (await readFile(file, "utf8"))
      .replace('from "ui"', `from "${ui}"`)
      .replace('from "lib"', `from "../lib-${library}.js"`);
    return transformWithOxc(source, file, {
      jsx: { runtime: "automatic", importSource: jsx, development: false },
    });
  },
};

/** Hono が部品を描いた回数を window.renders に数え、部品の名前を window.renderNames に入れる。signal を渡したときに、描き直していないことを確かめる */
const countRenders = {
  name: "count-renders",
  transform(code, id) {
    if (!/\/hono\/dist\/jsx\/dom\/render\.js|\/package\/dist\/jsx\/dom\/render\.js/.test(id))
      return;
    const counted = code.replaceAll(
      "func.call(null, props)",
      "(COUNTED(func), func.call(null, props))",
    );
    if (counted === code) throw new Error("hono の描画の処理が変わったので、回数を数えられない");
    // 状態を読む場所だけを描き直す Dynamic と、その中の Fragment、Hono が用意している小文字の要素は、部品ではないので数えない
    return `const COUNTED = ({ name }) => { if (/^[A-Z]/.test(name) && name !== "Dynamic" && name !== "Fragment") { globalThis.renders = (globalThis.renders ?? 0) + 1; (globalThis.renderNames ??= []).push(name); } };\n${counted}`;
  },
};

const isRunning = (pid) => {
  try {
    return process.kill(pid, 0);
  } catch (error) {
    return error.code === "EPERM";
  }
};

/**
 * 依存のキャッシュを、起動ごとに分ける。プラグインの構成が違うサーバーを続けて立てるので、起動のたびに作り直される。
 * 同じ場所を使うと、並列に動かしているほかの検査が、React を読み込めなくなる。
 * 終わったら消す。途中で止めて残ったものは、次の起動で消す
 */
const ownCache = () => {
  const root = "node_modules/.vite-hono";
  const own = `${root}/${process.pid}`;
  const remove = (path) => rmSync(path, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  for (const name of readdirSync(root))
    if (name === `${process.pid}` || !isRunning(Number(name))) remove(`${root}/${name}`);
  process.on("exit", () => remove(own));
  return own;
};

/** @param hono 試す hono のフォルダ。省略すると、インストールしているもの */
export const honoPages = (hono) => ({
  configFile: false,
  plugins: [scenes, countRenders],
  cacheDir: ownCache(),
  resolve: hono ? { alias: [{ find: /^hono\/(.*)$/, replacement: `${hono}/dist/$1` }] } : {},
  server: { port: 0, cors: true, fs: { strict: false }, watch: { ignored: [WORKTREES] } },
  // 途中で依存を見つけると、ページが読み込み直される
  optimizeDeps: {
    noDiscovery: true,
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ],
    exclude: ["hono"],
  },
});
