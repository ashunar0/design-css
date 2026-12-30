// packages/ を、npm に出す形（JavaScript と型定義）にする。
//   pnpm build:packages          各パッケージの dist/ に書き出す
//   pnpm build:packages --pack   続けて、packages/.tarballs/ に npm に出すファイル（.tgz）を作る
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

// 依存される側から順に
const COMPILED = ["core", "zag-hono-jsx", "react", "hono"];
const run = (command, ...args) => execFileSync(command, args, { stdio: "inherit" });

run("node", "scripts/build-hono.mjs");
for (const name of COMPILED) {
  const dist = `packages/${name}/dist`;
  await rm(dist, { recursive: true, force: true });
  run("node_modules/.bin/tsc", "-p", `packages/${name}`);
  // Node.js は、拡張子のない相対パスを読み込めない。tsc は足さないので、ここで足す
  for (const file of await readdir(dist, { recursive: true })) {
    if (!/\.(js|d\.ts)$/.test(file)) continue;
    const path = join(dist, file);
    const code = await readFile(path, "utf8");
    const full = (from) => {
      const found = [`${from}.js`, `${from}/index.js`].find((to) =>
        existsSync(join(dirname(path), to)),
      );
      if (!found) throw new Error(`${path} の ${from} が見つからない`);
      return found;
    };
    await writeFile(
      path,
      code
        // 生成したファイルの先頭の注意書きは、使う側には関係がない
        .replace(/^\/\/ packages\/react\/.*から作ったファイル。.*\n/m, "")
        .replace(
          /((?:from|import)\s*\(?\s*)"(\.[^"]*)"/g,
          (_, head, from) => `${head}"${full(from)}"`,
        ),
    );
  }
}

if (process.argv.includes("--pack")) {
  const target = resolve("packages/.tarballs");
  await rm(target, { recursive: true, force: true });
  await mkdir(target);
  for (const name of [...COMPILED, "styles"])
    run("pnpm", "--dir", `packages/${name}`, "pack", "--pack-destination", target);
}
