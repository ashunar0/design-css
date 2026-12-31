// npm に出すファイル（.tgz）を、リポジトリの外の空のフォルダに npm・yarn・bun・pnpm で入れ、
// 各パッケージの README にある例の型の確認とビルドが通るかを確かめる。
//   pnpm build:packages --pack   先に .tgz を作る
//   pnpm check:install           4 つを同時に動かす
//   pnpm check:install npm bun   指定したものだけを動かす
//   pnpm check:install --keep    作ったフォルダを残す
// 手元だけで動くレジストリを立て、自分の 5 つは .tgz から返し、ほかは npm から取得する。npm には何も送信しない
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { exampleOptions, writeExamples } from "./lib/readme.mjs";

const NPM = "https://registry.npmjs.org";
const run = promisify(execFile);
const args = process.argv.slice(2).filter((e) => !e.startsWith("--"));
const work = mkdtempSync(join(tmpdir(), "design-css-install-"));

/* ---- レジストリ ---- */
const own = new Map();
for (const file of readdirSync("packages/.tarballs").filter((e) => e.endsWith(".tgz"))) {
  const path = resolve("packages/.tarballs", file);
  const { stdout } = await run("tar", ["xzOf", path, "package/package.json"]);
  own.set(JSON.parse(stdout).name, {
    manifest: JSON.parse(stdout),
    data: readFileSync(path),
    file,
  });
}
if (own.size !== 5) throw new Error("先に pnpm build:packages --pack を実行してください");

const cache = new Map();
const fromNpm = (url, accept) => {
  const key = `${accept} ${url}`;
  if (!cache.has(key))
    cache.set(
      key,
      (async () => {
        const response = await fetch(NPM + url, { headers: accept ? { accept } : {} });
        const type = response.headers.get("content-type") ?? "";
        const body = Buffer.from(await response.arrayBuffer());
        return {
          status: response.status,
          type,
          body: type.includes("json") ? body.toString().replaceAll(NPM, base) : body,
        };
      })(),
    );
  return cache.get(key);
};
const server = createServer(async (request, response) => {
  // 取得だけを受け付ける。脆弱性の調査などの送信は、npm に渡さない
  if (request.method !== "GET") return void response.writeHead(404).end("{}");
  const url = decodeURIComponent(request.url);
  const tarball = [...own.values()].find((e) => url === `/-own/${e.file}`);
  if (tarball) return void response.end(tarball.data);
  const mine = own.get(url.slice(1));
  if (mine) {
    const { manifest, data, file } = mine;
    const dist = {
      tarball: `${base}/-own/${file}`,
      integrity: `sha512-${createHash("sha512").update(data).digest("base64")}`,
      shasum: createHash("sha1").update(data).digest("hex"),
    };
    const time = "2026-01-01T00:00:00.000Z";
    response.setHeader("content-type", "application/json");
    return void response.end(
      JSON.stringify({
        name: manifest.name,
        "dist-tags": { latest: manifest.version },
        versions: { [manifest.version]: { ...manifest, dist } },
        time: { created: time, modified: time, [manifest.version]: time },
      }),
    );
  }
  try {
    const { status, type, body } = await fromNpm(request.url, request.headers.accept);
    response.writeHead(status, { "content-type": type }).end(body);
  } catch (error) {
    response.writeHead(502).end(`${error}`);
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const base = `http://localhost:${server.address().port}`;

/* ---- アプリ。package.json に書くのは、README の「インストール」にあるものだけ ---- */
const root = JSON.parse(readFileSync("package.json", "utf8")).devDependencies;
const version = own.get("@design-css/core").manifest.version;
const pick = (...names) =>
  Object.fromEntries(names.map((name) => [name, own.has(name) ? version : root[name]]));
const apps = {
  react: {
    dependencies: pick("@design-css/react", "@design-css/styles", "react", "react-dom"),
    dev: pick("@types/react", "@types/react-dom"),
    jsx: "react",
    without: "hono",
  },
  hono: {
    dependencies: pick("@design-css/hono", "@design-css/styles", "hono"),
    dev: {},
    jsx: "hono/jsx",
    without: "react",
  },
  core: { dependencies: pick("@design-css/core"), dev: {}, without: "react" },
  "zag-hono-jsx": {
    dependencies: pick("zag-hono-jsx", "@zag-js/select", "hono"),
    dev: {},
    jsx: "hono/jsx",
    without: "react",
  },
};

function createApp(name, folder) {
  const { dependencies, dev, jsx } = apps[name];
  mkdirSync(join(folder, "src"), { recursive: true });
  const write = (path, text) =>
    writeFileSync(
      join(folder, path),
      typeof text === "string" ? text : JSON.stringify(text, null, 2),
    );
  write("package.json", {
    name: `try-${name}`,
    private: true,
    type: "module",
    dependencies,
    devDependencies: { ...dev, ...pick("typescript", "vite") },
  });
  write("tsconfig.json", {
    compilerOptions: exampleOptions(jsx),
    include: ["src"],
  });
  const { paths } = writeExamples(name, folder);
  const main = paths.find((path) => /main\.tsx?$/.test(path));
  if (!main) throw new Error(`packages/${name}/README.md に src/main のコードがない`);
  write(
    "index.html",
    `<!doctype html><html lang="ja"><meta charset="utf-8"><title>${name}</title><div id="root"></div><script type="module" src="/${main}"></script></html>`,
  );
  write(".npmrc", `registry=${base}/\n`);
  write(
    ".yarnrc.yml",
    `npmRegistryServer: "${base}"\nunsafeHttpWhitelist: ["localhost"]\nnodeLinker: node-modules\nenableTelemetry: false\n`,
  );
  write("yarn.lock", "");
}

const install = {
  npm: ["npm", "install", "--no-audit", "--no-fund"],
  yarn: ["yarn", "install", "--no-immutable"],
  bun: ["bun", "install"],
  pnpm: ["pnpm", "install", "--no-frozen-lockfile"],
};

let failed = 0;
async function tryManager(manager) {
  const store = join(work, manager, ".cache");
  // pnpm から起動すると、pnpm の設定が環境変数で渡る。ふだんのキャッシュも使わない
  const env = {
    ...Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !/^(npm|pnpm)_/i.test(key)),
    ),
    CI: "1",
    npm_config_cache: store,
    npm_config_userconfig: join(work, "none"),
    npm_config_store_dir: store,
    YARN_GLOBAL_FOLDER: store,
    BUN_INSTALL_CACHE_DIR: store,
  };
  for (const name of Object.keys(apps)) {
    const folder = join(work, manager, name);
    const lines = [];
    const step = async (title, [command, ...rest]) => {
      await run(command, rest, { cwd: folder, env, maxBuffer: 1 << 26 });
      lines.push(title);
    };
    try {
      createApp(name, folder);
      if (manager !== "yarn") rmSync(join(folder, "yarn.lock"));
      await step("インストール", install[manager]);
      const entries = readdirSync(join(folder, "node_modules"), { recursive: true });
      const has = (pack) =>
        entries.some(
          (e) => e === `${pack}/package.json` || e.endsWith(`/node_modules/${pack}/package.json`),
        );
      const { without, dependencies } = apps[name];
      if (has(without)) throw new Error(`${without} が入っている`);
      lines.push(`${without} なし`);
      if (dependencies["@design-css/styles"])
        cpSync(
          join(folder, "node_modules/@design-css/styles/design.template.css"),
          join(folder, "src/design.css"),
        );
      await step("型の確認", ["node", "node_modules/typescript/bin/tsc"]);
      await step("ビルド", [
        "node",
        "node_modules/vite/bin/vite.js",
        "build",
        "--logLevel",
        "warn",
      ]);
      if (dependencies["@design-css/styles"]) {
        // styles.css の代わりに、base.css とコンポーネントごとの CSS を読み込む
        const css = join(folder, "src/app.css");
        const entries = readdirSync("packages/styles/entries").filter((e) => e !== "base.css");
        const before = readFileSync(css, "utf8");
        const after = before.replace(
          '@import "@design-css/styles/styles.css";',
          ["base.css", ...entries].map((e) => `@import "@design-css/styles/${e}";`).join("\n"),
        );
        if (after === before) throw new Error("src/app.css に styles.css の @import がない");
        writeFileSync(css, after);
        await step("コンポーネントごとの CSS でのビルド", [
          "node",
          "node_modules/vite/bin/vite.js",
          "build",
          "--logLevel",
          "warn",
        ]);
      }
      const target = Object.keys(dependencies)[0];
      await step("Node.js での読み込み", [
        "node",
        "-e",
        `import("${target === "@design-css/core" ? `${target}/functions` : target}")`,
      ]);
      console.log(`  ok  ${manager} ${name}: ${lines.join("、")}`);
    } catch (error) {
      failed++;
      console.log(
        `  NG  ${manager} ${name}: ${[...lines, "ここで失敗"].join("、")}\n${`${error.stdout ?? ""}${error.stderr ?? ""}` || error.stack}`,
      );
    }
  }
}

const missing = [];
const managers = [];
for (const manager of args.length ? args : Object.keys(install)) {
  const found = await run(manager, ["--version"], { cwd: work }).catch(() => null);
  if (found) {
    managers.push(manager);
    console.log(`${manager} ${found.stdout.trim()}`);
  } else missing.push(manager);
}
await Promise.all(managers.map(tryManager));
server.close();
if (process.argv.includes("--keep")) console.log(work);
else rmSync(work, { recursive: true, force: true });
if (missing.length) console.log(`PC に入っていないので、確認していない: ${missing.join("、")}`);
console.log(failed ? `${failed} 件の問題があります` : "すべて確認できました");
process.exit(failed ? 1 : 0);
