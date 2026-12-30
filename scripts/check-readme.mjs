// パッケージの README が、公開している名前と CSS 変数に合っていることを確かめる。
//   pnpm check:readme
// README は npm のページに表示される。名前を変えたり足したりしたときに、直し忘れても、ほかの検査では見つからない
import { readFileSync, readdirSync } from "node:fs";
import { runnerImport } from "vite";

const problems = [];
const readme = (name) => readFileSync(`packages/${name}/README.md`, "utf8");
/** ` で囲んだ部分。コードの例は除く */
const quoted = (text) =>
  new Set([...text.replace(/^```[\s\S]*?^```/gm, "").matchAll(/`([^`\n]+)`/g)].map((m) => m[1]));
/** 見出しの下にある表の、` で囲んだ部分 */
const inTables = (text, heading) => {
  const section = text.split(/^## /m).find((part) => part.startsWith(`${heading}\n`)) ?? "";
  return quoted(section.match(/^\|.*$/gm)?.join("\n") ?? "");
};

/* ---- 名前。README にない名前と、README にだけある名前 ---- */
const ENTRIES = {
  react: { "src/index.ts": "コンポーネント", "src/functions/index.ts": "関数" },
  hono: { "src/index.ts": "コンポーネント", "src/functions/index.ts": "関数" },
  core: { "src/functions/index.ts": "関数" },
  "zag-hono-jsx": { "src/index.ts": "API" },
};
/** 表の中にある、名前ではないもの */
const IGNORED = new Set(["collection", "localStorage", "sessionStorage"]);
let names = 0;
for (const [name, entries] of Object.entries(ENTRIES)) {
  const text = readme(name);
  const mentioned = [...quoted(text)].map((e) => e.replace(/\(.*/, ""));
  for (const [entry, heading] of Object.entries(entries)) {
    const { module } = await runnerImport(`./packages/${name}/${entry}`, { logLevel: "error" });
    const exported = Object.keys(module);
    names += exported.length;
    for (const e of exported)
      if (!mentioned.includes(e)) problems.push(`packages/${name}/README.md に ${e} がない`);
    // API の表には、型や引数も書いてある
    if (heading === "API") continue;
    const listed = [...inTables(text, heading)].filter((e) => /^[A-Za-z]+$/.test(e));
    if (!listed.length) problems.push(`packages/${name}/README.md に「${heading}」の表がない`);
    for (const e of listed)
      if (!exported.includes(e) && !IGNORED.has(e))
        problems.push(`packages/${name}/README.md の ${e} は公開していない`);
  }
}

/* ---- CSS 変数。標準値の一覧にないものは、styles の README に書く ---- */
const STYLES = "packages/styles";
const css = (file) => readFileSync(`${STYLES}/${file}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const declared = new Set(
  ["design.template.css", "defaults.css"].flatMap((file) => css(file).match(/--ui-[\w-]+(?=:)/g)),
);
/** 読み込んでいる変数。Toast の位置のように、コンポーネントの側で使うものもある */
const used = new Set(
  [`${STYLES}/components`, "packages/react/src"]
    .flatMap((dir) => readdirSync(dir, { recursive: true }).map((file) => `${dir}/${file}`))
    .filter((file) => /\.(css|tsx?)$/.test(file))
    .flatMap((file) => [...readFileSync(file, "utf8").matchAll(/var\(\s*(--ui-[\w-]+)/g)])
    .map((match) => match[1]),
);
const documented = quoted(readme("styles"));
for (const e of used)
  if (!declared.has(e) && !documented.has(e))
    problems.push(`${e} が、defaults.css にも packages/styles/README.md にもない`);

for (const e of problems) console.log(e);
console.log(
  problems.length
    ? `${problems.length} 件の問題があります`
    : `問題はありません（${names} 個の名前と ${used.size} 個の CSS 変数）`,
);
process.exit(problems.length ? 1 : 0);
