// Hono 版の部品に、React 版と同じ操作をして、同じ結果になるかを確かめる。
//   pnpm check:hono-parts                    3 つのブラウザを同時に動かす
//   pnpm check:hono-parts chromium           1 つだけ動かす
//   pnpm check:hono-parts --only=tabs,tag    部品を選んで動かす
//   pnpm check:hono-parts --hono=<場所>      インストールしているものとは別の hono で動かす
//
// 部品を足すときは、scripts/hono/parts/ に次の 2 つを置く。React 用と Hono 用に分けず、同じ見本と操作を両方で使う
//   <名前>.jsx    見本。markup は HTML も比べるもの、scenes は操作だけを確かめるもの。
//                 "ui" は部品、"lib" は React と Hono で書き方が違うもの（lib-react.js と lib-hono.js）
//   <名前>.mjs    操作。group に { server: true } を渡すと、サーバーで描いた markup の HTML から始まる。
//                 helpers.mjs の start(page) で、ブラウザで描き直す
// Hono 版がまだない部品は、下の REACT_ONLY に名前を書く。React 版だけを動かす
import { readdir } from "node:fs/promises";
import { build, createServer } from "vite";
import { difference } from "./hono/html.mjs";
import checkIsland from "./hono/check-island.mjs";
import { check, settle, until } from "./lib/check.mjs";
import { honoPages } from "./lib/hono-pages.mjs";

const REACT_ONLY = new Set([]);

const option = (name) =>
  process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const honoDir = option("hono");
const config = honoPages(honoDir);
const files = await readdir(new URL("hono/parts/", import.meta.url));
const names = [
  ...files.filter((file) => file.endsWith(".jsx")).map((file) => file.slice(0, -4)),
  "island",
];
const only = option("only")?.split(",") ?? names;
const unknown = only.filter((name) => !names.includes(name));
if (unknown.length) throw new Error(`${unknown} はない。選べるのは ${names.join(", ")}`);

// ---- サーバーで描いた HTML ----

const server = await createServer({
  ...config,
  server: { middlewareMode: true },
  logLevel: "error",
});
const servers = {
  react: await server.ssrLoadModule("/scripts/hono/server-react.js"),
  hono: await server.ssrLoadModule("/scripts/hono/server-hono.js"),
};
const parts = [];
for (const name of only)
  if (name !== "island")
    parts.push({
      name,
      react: await servers.react.html(name),
      hono: REACT_ONLY.has(name) ? undefined : await servers.hono.html(name),
      operate: (await import(`./hono/parts/${name}.mjs`)).default,
    });
const islandHtml = servers.hono.island();
await server.close();

// ---- ビルドに含まれるもの ----

const bundle = async (code) => {
  const id = "\0entry.js";
  const result = await build({
    configFile: false,
    logLevel: "error",
    resolve: config.resolve,
    plugins: [
      {
        name: "entry",
        resolveId: (source) => (source === "entry" ? id : null),
        load: (source) => (source === id ? code : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      rolldownOptions: { input: "entry", preserveEntrySignatures: "strict" },
    },
  });
  return [
    ...new Set(
      [result]
        .flat()
        .flatMap(({ output }) => output)
        .flatMap((chunk) => Object.keys(chunk.modules ?? {})),
    ),
  ];
};
const packagesOf = (modules) =>
  [
    ...new Set(
      modules
        .map((file) => file.match(/.*node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1])
        .filter(Boolean),
    ),
  ].sort();
// Zag.js と、Zag.js が使うもの（位置の計算、変化の通知、日付の計算）
const ZAG =
  /^(@zag-js\/(?!react$).+|@floating-ui\/(core|dom|utils)|proxy-compare|@internationalized\/date)$/;
const bundled = packagesOf(await bundle(`export * from "/packages/hono/src/index.ts"`));

// ---- フォーカスの枠 ----

/**
 * キーボードで選択した部品のうち、枠がブラウザの標準のままのものを window.defaultRings に集める。
 * 標準の枠は、outline-style が auto になる。部品の CSS に :focus-visible を書き忘れると、--ui-color-ring を変えても変わらない
 */
const watchRings = (page) =>
  page.evaluate(() => {
    const names = (window.defaultRings = new Set());
    window.checkRing = (element = document.activeElement) => {
      if (!element?.matches("[data-scope]:focus-visible")) return;
      const { outlineStyle, opacity } = getComputedStyle(element);
      // FileUpload の入力欄のように、透明にして、隣の要素に枠を表示するものは除く
      if (outlineStyle === "auto" && opacity !== "0")
        names.add(`${element.dataset.scope} の ${element.dataset.part}`);
    };
    // 部品の動きを変えないように、フォーカスが移った直後ではなく、次に描くときに調べる
    const frame = window.requestAnimationFrame.bind(window);
    document.addEventListener("focusin", () => frame(() => window.checkRing()), true);
  });
/** 表示されている部品と、閉じている Dialog・Popover の中の部品に、順にフォーカスする。ページは元に戻さない */
const focusAll = async (page) => {
  // 最後の操作がキーボードなら、focus() で移っても :focus-visible になる
  await page.keyboard.press("Shift");
  await page.evaluate(() => {
    const visit = (root) => {
      for (const element of root.querySelectorAll("[data-scope]")) {
        if (!element.matches("a, button, input, textarea, select, [tabindex]")) continue;
        element.focus();
        if (document.activeElement === element) window.checkRing(element);
      }
    };
    visit(document);
    for (const dialog of document.querySelectorAll(
      "dialog[data-scope]:not([open], :popover-open)",
    )) {
      if (dialog.popover) dialog.showPopover();
      else dialog.show();
      visit(dialog);
    }
  });
};

// ---- 操作 ----

/** server=1 で開いた画面に、サーバーで描いた HTML を入れておく */
const serverHtml = {
  name: "server-html",
  transformIndexHtml(html, { originalUrl }) {
    const url = new URL(originalUrl, "http://localhost");
    if (!url.searchParams.has("server")) return;
    const part = parts.find(({ name }) => name === url.searchParams.get("part"));
    const library = url.pathname.match(/(\w+)\.html$/)[1];
    return html.replace(
      '<div id="root">',
      () => `<div id="root">${part[library][url.searchParams.get("scene")]}`,
    );
  },
};

await check(
  "#root > *",
  async ({ engine, group: start, same }) => {
    // 負荷が高いと、Firefox はボタンを 1 回押すのに 3 秒以上かかることがある。標準の 5 秒では足りない
    const rings = new Set();
    const group = (title, test, options) =>
      start(
        title,
        async (page) => {
          page.setDefaultTimeout(15_000);
          await watchRings(page);
          await test(page);
          for (const name of await page.evaluate(() => [...(window.defaultRings ?? [])]))
            rings.add(name);
        },
        options,
      );
    same(
      "ビルドに含まれるパッケージは、hono と Zag.js だけ",
      bundled.filter((name) => !ZAG.test(name)),
      honoDir ? [] : ["hono"],
    );

    for (const part of parts) {
      const scenes = Object.keys(part.react);
      // 最初に描いた DOM。React 版と Hono 版の両方を集めてから比べる
      const doms = { react: {}, hono: {} };
      const operate = async (library) => {
        const open = (title, scene, test, { server, ...options } = {}) =>
          group(`${library} ${title}`, test, {
            path: `scripts/hono/${library}.html`,
            query: `part=${part.name}&scene=${scene}${server ? "&server=1" : ""}`,
            ...options,
          });
        const equal = (title, actual, expected) => same(`${library} ${title}`, actual, expected);
        for (const scene of scenes)
          await open(`${scene} の表示`, scene, async (page) => {
            await settle(page);
            doms[library][scene] = await page.locator("#root").innerHTML();
            await focusAll(page);
          });
        await part.operate({
          engine,
          group: open,
          equal,
          /**
           * 操作の間に、Hono が部品を描き直さないことを確かめる。使う側と部品の両方を見る。
           * added は、操作で要素が増える部品の名前。増えた分は描くので、結果から除く
           */
          renders: async (title, page, operate, added = []) => {
            await settle(page);
            await page.evaluate(() => (window.renderNames = []));
            await operate();
            await settle(page);
            if (library !== "hono") return;
            const names = await page.evaluate(() => window.renderNames);
            equal(
              `${title}: 描き直した部品`,
              [...new Set(names)].filter((name) => !added.includes(name)),
              [],
            );
          },
          /** 期待する値になるまで待つ */
          soon: async (title, read, expected) =>
            equal(title, await until(read, expected), expected),
          /** Hono の動作による違い。直ったら気づけるように、違う結果になることを確かめる */
          differs: async (title, read, expected) =>
            equal(
              `${title}${library === "hono" ? "（React と違う）" : ""}`,
              await until(read, expected[library]),
              expected[library],
            ),
        });
      };
      await Promise.all((part.hono ? ["react", "hono"] : ["react"]).map(operate));
      if (!part.hono) continue;
      for (const scene of scenes) {
        same(
          `${scene}: サーバーで描いた HTML が同じ`,
          difference(part.react[scene], part.hono[scene]),
          [],
        );
        const [react, hono] = [doms.react[scene], doms.hono[scene]];
        if (react && hono)
          same(`${scene}: ブラウザで描いた DOM が同じ`, difference(react, hono), []);
      }
    }

    if (only.includes("island"))
      await checkIsland(islandHtml, {
        engine,
        group,
        same,
        soon: async (title, read, expected) => same(title, await until(read, expected), expected),
      });
    same("枠がブラウザの標準のままの部品がない", [...rings].sort(), []);
  },
  { ...config, plugins: [...config.plugins, serverHtml] },
);
