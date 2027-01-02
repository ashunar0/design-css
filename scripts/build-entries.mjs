// コンポーネントごとに読み込む CSS（@design-css/styles/button.css など）と base.css を作る。
//   pnpm build:entries   packages/styles/entries/ に書き出す
//   pnpm check:entries   書き出したファイルが、今のコンポーネントと CSS から作ったものと同じかを確かめる
// 必要な CSS は、手で書いた表を持たず、コンポーネントが付ける data-scope と、CSS のセレクタから決める。並べる順は styles.css と同じ。
// あわせて、CSS の漏れと、読み込む順番で見た目が変わる指定がないことも確かめる
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { conflicts, readSheets } from "./lib/entries-css.mjs";
import { parse } from "./lib/to-hono.mjs";

const STYLES = "packages/styles";
const ENTRIES = `${STYLES}/entries`;
const problems = [];

const stylesCss = readFileSync(`${STYLES}/styles.css`, "utf8");
const layers = stylesCss.match(/^@layer [^{;]+;$/gm).join("\n");
const sheets = readSheets(STYLES, stylesCss);
const paths = [...sheets.keys()];

/* ---- コンポーネント ---- */
/** 型だけの import は、実行時には読み込まない */
const typeOnly = ({ importKind, exportKind, specifiers }) =>
  [importKind, exportKind].includes("type") ||
  (specifiers?.length > 0 &&
    specifiers.every((e) => [e.importKind, e.exportKind].includes("type")));
/** 構文木から、描画する data-scope と、読み込むファイルを集める */
function inspect(file) {
  const scopes = new Set();
  const imports = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (/^(Import|Export\w*)Declaration$/.test(node.type) && node.source && !typeOnly(node))
      imports.push(node.source.value);
    const key = node.type === "JSXAttribute" ? node.name.name : (node.key?.value ?? node.key?.name);
    if (key === "data-scope" && node.value) {
      if (typeof node.value.value === "string") scopes.add(node.value.value);
      else problems.push(`${file} の data-scope は、文字列で直接書く`);
    }
    for (const value of Object.values(node)) visit(value);
  };
  visit(parse(readFileSync(file, "utf8"), file).body);
  // Zag.js が付ける data-scope は、パッケージの名前と同じ。違うものがないことは下で確かめる
  for (const from of imports)
    if (from.startsWith("@zag-js/")) scopes.add(from.slice("@zag-js/".length));
  return { scopes, imports };
}
const inspected = new Map();
/** file から読み込むファイルをたどる */
function reach(file, found = new Set()) {
  if (found.has(file)) return found;
  found.add(file);
  if (!inspected.has(file)) inspected.set(file, inspect(file));
  for (const from of inspected.get(file).imports) {
    if (!from.startsWith(".")) continue;
    const base = resolve(dirname(file), from);
    const next = [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((e) => existsSync(e));
    if (!next) throw new Error(`${file} が読み込む ${from} が見つからない`);
    reach(next, found);
  }
  return found;
}

/** どの画面でも必要な CSS。セレクタに data-scope の条件がない */
const base = paths.filter((path) => sheets.get(path).matches(new Set()));
const entriesOf = (library) => {
  const index = resolve(`packages/${library}/src/index.ts`);
  return new Map(
    inspect(index)
      .imports.filter((from) => from.includes("/components/"))
      .map((from) => {
        const files = [...reach(resolve(dirname(index), from, "index.ts"))];
        const scopes = new Set(files.flatMap((file) => [...inspected.get(file).scopes]));
        const wanted = new Set(
          paths.filter((path) => !base.includes(path) && sheets.get(path).matches(scopes)),
        );
        // Set は、回している間に足したものも順番が来る
        for (const path of wanted)
          for (const dependency of sheets.get(path).dependencies()) wanted.add(dependency);
        const needed = paths.filter((path) => wanted.has(path));
        // 別の方法でも求めて、漏れを見つける。読み込んだフォルダと同じ名前の CSS は、必ず要る
        for (const file of files) {
          const folder = /\/src\/(?:generated\/)?components\/([\w-]+)\//.exec(file)?.[1];
          const own = `./components/${folder}/${folder}.css`;
          if (sheets.has(own) && !needed.includes(own))
            problems.push(`${library} の ${from} に必要な ${own} が漏れる`);
        }
        return [from.split("/").at(-1), { needed, scopes }];
      }),
  );
};
const entries = entriesOf("react");
for (const [name, { needed }] of entriesOf("hono"))
  if (`${entries.get(name)?.needed}` !== `${needed}`)
    problems.push(`${name} に必要な CSS が、React 版と Hono 版で違う`);

const require = createRequire(resolve("packages/react/package.json"));
for (const { imports } of inspected.values())
  for (const from of imports) {
    if (!from.startsWith("@zag-js/")) continue;
    const { anatomy } = await import(require.resolve(from));
    const scope = anatomy && Object.values(anatomy.build())[0].attrs["data-scope"];
    if (scope && scope !== from.slice("@zag-js/".length))
      problems.push(`${from} の data-scope は ${scope}`);
  }

/* ---- CSS ---- */
for (const file of readdirSync(`${STYLES}/components`, { recursive: true }))
  if (file.endsWith(".css") && !sheets.has(`./components/${file}`))
    problems.push(`styles.css が components/${file} を読み込んでいない`);
for (const path of paths)
  if (!base.includes(path) && ![...entries.values()].some(({ needed }) => needed.includes(path)))
    problems.push(`${path} が、どのコンポーネントの CSS にも入らない`);
// Table の中の Checkbox のように、2 つのコンポーネントに関わるルールは、どちらかの CSS に必ず入っていればよい
const isLoaded = (path, scope) => {
  const users = [...entries.values()].filter(({ scopes }) => scopes.has(scope));
  return users.length > 0 && users.every(({ needed }) => needed.includes(path));
};
for (const [path, { rules }] of sheets)
  for (const { selector, branches } of base.includes(path) ? [] : rules)
    for (const scopes of branches)
      if (!scopes.some((scope) => isLoaded(path, scope)))
        problems.push(`${path} の ${selector} が、必要な画面に入らない`);
problems.push(...conflicts(sheets));

/* ---- 出力 ---- */
const HEAD =
  "/* packages/styles/styles.css とコンポーネントから作ったファイル。直接編集しない（pnpm build:entries） */\n";
const render = (list) =>
  `${HEAD}${layers}\n\n${list.map((path) => `@import ".${path}";\n`).join("")}`;
/** 必要な CSS と一緒に、base.css がないときの表示も入れる */
const component = (needed) => render(["./missing-base.css", ...needed]);
const output = new Map([
  ["base.css", render(base)],
  ...[...entries].map(([name, { needed }]) => [`${name}.css`, component(needed)]),
]);

if (process.argv.includes("--check")) {
  const written = existsSync(ENTRIES) ? readdirSync(ENTRIES) : [];
  for (const file of new Set([...written, ...output.keys()]))
    if (!written.includes(file) || readFileSync(join(ENTRIES, file), "utf8") !== output.get(file))
      problems.push(`${ENTRIES}/${file} が古い（pnpm build:entries で作り直す）`);
} else {
  rmSync(ENTRIES, { recursive: true, force: true });
  mkdirSync(ENTRIES);
  for (const [file, css] of output) writeFileSync(join(ENTRIES, file), css);
}
for (const problem of new Set(problems)) console.log(problem);
console.log(
  problems.length
    ? `${new Set(problems).size} 件の問題があります`
    : `問題はありません（base.css と、コンポーネントごとの CSS ${entries.size} 件）`,
);
process.exit(problems.length ? 1 : 0);
