// Hono JSX 用の部品を、React 版（packages/react/src）から作る。
//   pnpm build:hono    packages/hono/src/generated/ に書き出す
//   pnpm check:hono    書き出したファイルが、今の React 版から作ったものと同じかを確かめる
// 作る部品は packages/hono/src/index.ts に並べたものと、それらが読み込むファイル。
// packages/hono/src/ に同じ場所のファイル（lib/use-form-reset.ts など）があれば、変換せずにそれを使う。
// React に依存しないファイルは packages/core に置く。packages/react にあればエラーにする
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { importsOf, toHono } from "./lib/to-hono.mjs";

const PACKAGES = fileURLToPath(new URL("../packages", import.meta.url));
const REACT = "react/src";
const HONO = "hono/src";
const ENTRY = `${HONO}/index.ts`;
const GENERATED = `${HONO}/generated`;

const locate = (path) => {
  const found = [`${path}.tsx`, `${path}.ts`, `${path}/index.ts`].find((file) =>
    existsSync(join(PACKAGES, REACT, file)),
  );
  if (!found) throw new Error(`${path} が見つからない`);
  return found;
};
/** from から見た to の場所 */
const pathTo = (from, to) => {
  const path = relative(dirname(from), to).replace(/(\/index)?\.tsx?$/, "");
  return path.startsWith(".") ? path : `./${path}`;
};

/** Hono 用に手で書いたファイルの場所 */
const handwritten = (file) =>
  existsSync(join(PACKAGES, HONO, file)) ? `${HONO}/${file}` : undefined;

/** 読み込むファイルをたどって集める。needed は、React に依存するので変換が要るか */
const files = new Map();
async function collect(file) {
  if (files.has(file)) return files.get(file);
  if (handwritten(file)) return files.set(file, { needed: true, written: true }).get(file);
  const source = await readFile(join(PACKAGES, REACT, file), "utf8");
  const info = { source, needed: file.endsWith(".tsx") };
  files.set(file, info);
  for (const from of importsOf(source, file)) {
    if (!from.startsWith(".")) info.needed = true;
    else if ((await collect(locate(join(dirname(file), from)))).needed) info.needed = true;
  }
  return info;
}

/** @returns 出力するファイルの場所と中身 */
export async function buildHono(entry = ENTRY) {
  const source = await readFile(join(PACKAGES, entry), "utf8");
  for (const from of importsOf(source, entry))
    await collect(locate(from.replace("./generated/", "")));
  const output = new Map();
  for (const [file, { source, needed, written }] of files) {
    if (!needed || written) continue;
    const target = `${GENERATED}/${file}`;
    const code = toHono(source, file, {
      types: pathTo(target, `${HONO}/jsx.ts`),
      state: pathTo(target, `${HONO}/lib/state.ts`),
      effects: pathTo(target, `${HONO}/lib/effects.ts`),
      resolve: (from) => {
        const imported = locate(join(dirname(file), from));
        if (files.get(imported).written) return pathTo(target, handwritten(imported));
        if (files.get(imported).needed) return from;
        throw new Error(
          `packages/${REACT}/${imported} は React に依存しないので、packages/core に置く`,
        );
      },
    });
    const pragma = file.endsWith(".tsx") ? "/** @jsxImportSource hono/jsx */\n" : "";
    output.set(
      target,
      `${pragma}// ${join("packages", REACT, file)} から作ったファイル。直接編集しない（pnpm build:hono）\n${code}`,
    );
  }
  return output;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const output = await buildHono();
  if (process.argv.includes("--check")) {
    const written = existsSync(join(PACKAGES, GENERATED))
      ? (await readdir(join(PACKAGES, GENERATED), { recursive: true, withFileTypes: true }))
          .filter((entry) => entry.isFile())
          .map((entry) => relative(PACKAGES, join(entry.parentPath, entry.name)))
      : [];
    const wrong = [];
    for (const file of new Set([...written, ...output.keys()]))
      if (
        !output.has(file) ||
        !written.includes(file) ||
        (await readFile(join(PACKAGES, file), "utf8")) !== output.get(file)
      )
        wrong.push(file);
    console.log(
      wrong.length
        ? `React 版と合わないファイル（pnpm build:hono で作り直す）\n${wrong.join("\n")}`
        : `${output.size} ファイルとも、React 版と合っています`,
    );
    process.exit(wrong.length ? 1 : 0);
  }
  await rm(join(PACKAGES, GENERATED), { recursive: true, force: true });
  for (const [file, code] of output) {
    await mkdir(dirname(join(PACKAGES, file)), { recursive: true });
    await writeFile(join(PACKAGES, file), code);
  }
  console.log(`${output.size} ファイルを packages/${GENERATED}/ に書き出しました`);
}
