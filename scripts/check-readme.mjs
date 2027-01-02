// パッケージの README が、公開している名前と CSS 変数に合っていることと、例のコードの型が正しいことを確かめる。
//   pnpm check:readme
// README は npm のページに表示される。名前を変えたり足したりしたときに、直し忘れても、ほかの検査では見つからない
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { runnerImport } from "vite";
import { exampleOptions, writeExamples } from "./lib/readme.mjs";

const problems = [];
const readme = (name) => readFileSync(`packages/${name}/README.md`, "utf8");
/** ` で囲んだ部分。コードの例は除く */
const quoted = (text) =>
  new Set([...text.replace(/^```[\s\S]*?^```/gm, "").matchAll(/`([^`\n]+)`/g)].map((m) => m[1]));
/**
 * 見出しの下にある表の、` で囲んだ部分。コンポーネントごとの説明（###）にある props の表は除く。
 * 関数は「useCopy(timeout?)」のように引数も書くので、その名前だけを使う
 */
const inTables = (text, heading) => {
  const section = text.split(/^## /m).find((part) => part.startsWith(`${heading}\n`)) ?? "";
  if (heading === "関数") return [...section.matchAll(/^\| `(\w+)\(/gm)].map((match) => match[1]);
  return [
    ...quoted(
      section
        .split(/^### /m)[0]
        .match(/^\|.*$/gm)
        ?.join("\n") ?? "",
    ),
  ];
};

/* ---- 名前。README にない名前と、README にだけある名前 ---- */
const ENTRIES = {
  react: { "src/index.ts": "コンポーネント", "src/functions/index.ts": "関数" },
  hono: { "src/index.ts": "コンポーネント", "src/functions/index.ts": "関数" },
  core: { "src/functions/index.ts": "関数" },
  "zag-hono-jsx": { "src/index.ts": "API" },
};
/** 表の中にある、名前ではないもの */
const IGNORED = new Set(["collection"]);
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
    const listed = inTables(text, heading).filter((e) => /^[A-Za-z]+$/.test(e));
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

/* ---- コンポーネントごとの CSS ---- */
const listed =
  readme("styles")
    .split("\n## コンポーネント\n")[1]
    ?.match(/^`accordion`.*$/m)?.[0] ?? "";
const files = readdirSync(`${STYLES}/entries`).filter((e) => e !== "base.css");
if (`${[...quoted(listed)]}` !== `${files.map((e) => e.replace(".css", "")).sort()}`)
  problems.push("packages/styles/README.md のコンポーネントの一覧が、entries/ のファイルと違う");

/* ---- 例のコードの型。公開するファイルでの確認は check:install で行う ---- */
const JSX = { react: "react", hono: "hono/jsx", "zag-hono-jsx": "hono/jsx" };
const EXAMPLES = resolve("node_modules/.readme");
rmSync(EXAMPLES, { recursive: true, force: true });
let examples = 0;
for (const name of Object.keys(ENTRIES)) {
  const folder = `${EXAMPLES}/${name}`;
  mkdirSync(folder, { recursive: true });
  const { paths, unnamed } = writeExamples(name, folder);
  for (const line of unnamed)
    problems.push(`packages/${name}/README.md の「${line}」で始まる例に、ファイルの場所がない`);
  examples += paths.length;
  // ルートの依存にないパッケージも読み込めるようにする
  const sources = Object.keys(ENTRIES).flatMap((e) => {
    const { name: pack, exports } = JSON.parse(readFileSync(`packages/${e}/package.json`, "utf8"));
    return Object.entries(exports).map(([entry, file]) => [
      pack + entry.slice(1),
      [resolve(`packages/${e}`, file)],
    ]);
  });
  writeFileSync(
    `${folder}/tsconfig.json`,
    JSON.stringify({
      compilerOptions: {
        ...exampleOptions(JSX[name]),
        // パッケージのソースも一緒に確認するので、ソースの tsconfig.json にない指定は外す
        exactOptionalPropertyTypes: false,
        paths: Object.fromEntries(sources),
        skipLibCheck: true,
      },
      files: paths.filter((path) => /\.tsx?$/.test(path)),
    }),
  );
  try {
    execFileSync("node", ["node_modules/typescript/bin/tsc", "-p", folder], { encoding: "utf8" });
  } catch (error) {
    problems.push(`packages/${name}/README.md の例に、型の誤りがある\n${error.stdout}`);
  }
}

for (const e of problems) console.log(e);
console.log(
  problems.length
    ? `${problems.length} 件の問題があります`
    : `問題はありません（${names} 個の名前、${used.size} 個の CSS 変数、${examples} 個の例）`,
);
process.exit(problems.length ? 1 : 0);
