import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { serverHtml } from "./tests/lib/commands.ts";
import { countRenders } from "./tests/lib/count-renders.ts";
import { cssEntries } from "./tests/lib/css-entries.ts";

const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));
/** BROWSERS=chromium のように選べる。省略すると 3 つ */
const browsers = (process.env.BROWSERS ?? "chromium,firefox,webkit").split(",");

/** 負荷が高いときに、時間切れで失敗しないようにする。標準では、expect.poll は 1 秒、テストは 5 秒か 15 秒で失敗する */
const patience = { testTimeout: 60_000, expect: { poll: { timeout: 10_000 } } };

const libraries = {
  react: {
    ui: "packages/react/src/components",
    lib: "packages/react/src/lib",
    presence: "packages/react/src/lib/use-presence",
    jsx: "react",
    other: "hono",
  },
  hono: {
    ui: "packages/hono/src/generated/components",
    lib: "packages/hono/src/lib",
    presence: "packages/hono/src/generated/lib/use-presence",
    jsx: "hono/jsx",
    other: "react",
  },
};
type Library = keyof typeof libraries;

/** React 版と Hono 版の違い。#ui がコンポーネント、#jsx が useState など、#lib が描画の方法 */
const shared = (name: Library) => {
  const { ui, lib, presence, jsx } = libraries[name];
  return {
    plugins: name === "hono" ? [cssEntries, countRenders] : [cssEntries],
    oxc: { jsx: { runtime: "automatic" as const, importSource: jsx } },
    resolve: {
      alias: {
        "#ui": path(ui),
        "#lib": path(`tests/lib/${name}.js`),
        "#server": path(`tests/lib/${name}-server.js`),
        "#jsx": jsx,
        // コンポーネントの土台。tests/state/ だけで使う
        "#state": path(`${lib}/state`),
        "#zag": path(`${lib}/zag`),
        "#presence": path(presence),
      },
    },
  };
};
/** tabs.hono.test.jsx のように書くと、そちらだけで動かす */
const onlyOther = (name: Library) => `tests/**/*.${libraries[name].other}.*`;

/** packages/ のパッケージが使う、npm の依存。ルートからは読み込めないので、"@design-css/react > @zag-js/react" の形にする */
const npmDependencies = (folder: string, from: string): string[] => {
  const file = path(`packages/${folder}/package.json`);
  const { dependencies = {} } = JSON.parse(readFileSync(file, "utf8")) as {
    dependencies?: Record<string, string>;
  };
  return Object.entries(dependencies).flatMap(([name, version]) => {
    const id = `${from} > ${name}`;
    if (version.startsWith("workspace:")) return npmDependencies(name.split("/").at(-1)!, id);
    return name === "@zag-js/types" ? [] : [id];
  });
};

const provider = { actionTimeout: 15_000 };

/**
 * 本物のブラウザ。*.test.jsx は Chromium だけ、*.all.test.jsx は 3 つ、*.touch.test.jsx はタッチ端末の Chromium で動かす。
 * タッチは、途中で元に戻しても、Linux では (hover: none) が true のまま残るので、ほかのテストとページを分ける
 */
const inBrowser = (name: Library) => ({
  ...shared(name),
  // すべての依存を先に変換する。途中で見つかると、ページが読み込み直され、テストが失敗する
  optimizeDeps: {
    include: [
      ...(name === "react"
        ? ["react", "react-dom", "react-dom/client", "react/jsx-dev-runtime"]
        : []),
      ...npmDependencies(name, `@design-css/${name}`),
    ],
    exclude: name === "hono" ? ["hono"] : [],
  },
  test: {
    name,
    setupFiles: ["tests/lib/setup.js", "tests/lib/setup-css.js"],
    ...patience,
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright(provider),
      commands: { serverHtml },
      viewport: { width: 1280, height: 900 },
      instances: [
        ...browsers.map((browser) => ({
          browser: browser as "chromium",
          include: browser === "chromium" ? ["tests/**/*.test.jsx"] : ["tests/**/*.all.test.jsx"],
          exclude: [onlyOther(name), "tests/**/*.{dom,server,touch}.test.jsx"],
        })),
        ...(browsers.includes("chromium")
          ? [
              {
                browser: "chromium" as const,
                // release-check.yml は、名前の最後の (chromium) で選ぶ
                name: `${name} touch (chromium)`,
                // 上の provider とは合わさらず、置き換わる
                provider: playwright({ ...provider, contextOptions: { hasTouch: true } }),
                include: ["tests/**/*.touch.test.jsx"],
                exclude: [onlyOther(name)],
                // ほかのテストが終わってから動かす。同時に動かすと、ほかのテストが使えるページが減る
                sequence: { groupOrder: 1 },
              },
            ]
          : []),
      ],
    },
  },
});

/** happy-dom。属性と、signal での描き直しの回数だけに使う。フォーカス・CSS・開閉は再現しない */
const inDom = (name: Library) => ({
  ...shared(name),
  test: {
    name: `${name}-dom`,
    environment: "happy-dom",
    include: ["tests/**/*.dom.test.jsx"],
    exclude: [onlyOther(name)],
    setupFiles: ["tests/lib/setup.js"],
    ...patience,
    // countRenders が hono を変換できるようにする
    server: { deps: { inline: [/\/hono\//, /zag-hono-jsx/] } },
  },
});

/** document のない Node.js。サーバーで作る HTML だけに使う */
const onServer = (name: Library) => ({
  ...shared(name),
  test: {
    name: `${name}-server`,
    environment: "node",
    include: ["tests/**/*.server.test.jsx"],
    exclude: [onlyOther(name)],
    setupFiles: ["tests/lib/setup.js"],
    // React 版と Hono 版の HTML を比べるテストが、負荷の高いときに標準の 5 秒を超えた
    ...patience,
  },
});

export default defineConfig({
  test: {
    // 標準の数では、6 つのブラウザと Node.js が同時に動き、Firefox が接続の時間切れで動かないことがある
    maxWorkers: 4,
    // --changed のときに、全部を動かすファイル。標準の指定は置き換わるので、必要なものをすべて書く
    forceRerunTriggers: [
      "**/package.json",
      "**/pnpm-lock.yaml",
      "**/vitest.config.*",
      "**/packages/styles/entries/*.css",
    ],
    projects: [
      {
        test: {
          name: "node",
          include: ["tests/**/*.node.test.{ts,js}"],
          setupFiles: ["tests/lib/setup.js"],
          ...patience,
        },
      },
      onServer("react"),
      onServer("hono"),
      inDom("react"),
      inDom("hono"),
      inBrowser("react"),
      inBrowser("hono"),
    ],
  },
});
