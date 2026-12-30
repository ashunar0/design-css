// 読み込んでいるパッケージが、それぞれの package.json に書いてあることと、公開するパッケージのバージョンがそろっていることを確かめる。
//   pnpm check:deps
// 書き忘れても、上のフォルダの node_modules にあれば動いてしまい、ほかの場所に入れたときに初めて失敗する
import { readdirSync, readFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { join } from "node:path";

const OWN = ["dependencies", "peerDependencies"];
const ALL = [...OWN, "devDependencies"];

/** 調べる場所と、名前があればよい欄。公開するコードでは、devDependencies だけにあるものを認めない */
const targets = [
  {
    manifest: "package.json",
    paths: ["demo", "scripts", "vite.config.ts"],
    fields: ALL,
  },
];
const versions = [];
for (const { name } of readdirSync("packages", { withFileTypes: true }).filter(
  (e) => e.isDirectory() && !e.name.startsWith("."),
)) {
  const manifest = `packages/${name}/package.json`;
  const inside = readdirSync(`packages/${name}`).filter(
    (e) => !["dist", "node_modules"].includes(e),
  );
  const isTest = (e) => ["test", "example"].includes(e);
  versions.push(JSON.parse(readFileSync(manifest, "utf8")).version);
  targets.push({
    manifest,
    paths: inside.filter((e) => !isTest(e)).map((e) => `packages/${name}/${e}`),
    fields: OWN,
  });
  targets.push({
    manifest,
    paths: inside.filter(isTest).map((e) => `packages/${name}/${e}`),
    fields: ALL,
  });
}

const list = (path) => {
  try {
    return readdirSync(path, { recursive: true }).map((e) => join(path, e));
  } catch (error) {
    if (error.code === "ENOTDIR") return [path];
    throw error;
  }
};

/** from "x"、import "x"、import("x")、require("x")、CSS の @import "x" */
const IMPORT =
  /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\(\s*)["']([^"'\n]+)["']|@(?:import|plugin)\s+(?:url\()?["']([^"'\n]+)["']/g;
/** パッケージの名前として正しいもの。文字列の中の ${…} などを除く */
const NAME = /^(@[a-z\d][\w.-]*\/)?[a-z\d][\w.-]*$/;
/** パッケージではなく、Vite の設定で付けた名前（scripts/lib/hono-pages.mjs） */
const ALIASES = new Set(["ui", "lib"]);
const withoutComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

let files = 0;
const missing = new Map();
for (const { manifest, paths, fields } of targets) {
  const json = JSON.parse(readFileSync(manifest, "utf8"));
  const known = new Set([json.name, ...fields.flatMap((field) => Object.keys(json[field] ?? {}))]);
  for (const path of paths.flatMap(list).filter((e) => /\.(m?[jt]sx?|css|html)$/.test(e))) {
    files++;
    for (const [, js, css] of withoutComments(readFileSync(path, "utf8")).matchAll(IMPORT)) {
      const from = js ?? css;
      if (/^[./]|^[a-z]+:/.test(from) || isBuiltin(from)) continue;
      const name = from
        .split("/")
        .slice(0, from.startsWith("@") ? 2 : 1)
        .join("/");
      if (known.has(name) || ALIASES.has(name) || !NAME.test(name)) continue;
      const key = `${manifest} に ${name} がない`;
      missing.set(key, [...(missing.get(key) ?? []), path]);
    }
  }
}

if (new Set(versions).size > 1)
  missing.set(`packages/ のバージョンがそろっていない（${versions.join("、")}）`, []);
for (const [message, paths] of missing)
  console.log(`${message}\n${[...new Set(paths)].map((e) => `  ${e}`).join("\n")}`);
console.log(
  missing.size ? `${missing.size} 件の問題があります` : `問題はありません（${files} ファイル）`,
);
process.exit(missing.size ? 1 : 0);
