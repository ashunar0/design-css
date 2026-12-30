// Hono 版の部品の関数が、操作ごとに何回呼ばれるかを数える。合否は決めず、直す前とあとを比べるために使う。
//   node scripts/hono/count-renders.mjs chromium
import { check, settle } from "../lib/check.mjs";
import { honoPages } from "../lib/hono-pages.mjs";

const config = honoPages();
config.plugins.push({
  name: "count-renders",
  enforce: "post",
  transform(code, id) {
    const file = id.match(/\/hono\/src\/generated\/components\/.*?([\w-]+)\.tsx/)?.[1];
    if (!file) return;
    return code.replace(
      /^(?:export )?function ([A-Z]\w*)\([^]*?\) \{\n/gm,
      (start, name) => `${start}(globalThis.renderedParts ??= []).push("${file}.${name}");\n`,
    );
  },
});

const press = (name) => (page) => page.getByRole("button", { name, exact: true }).click();
const escape = (page) => page.keyboard.press("Escape");
const SCENES = [
  [
    "popover",
    "WithDialog",
    [
      ["開く", press("請求書の詳細")],
      ["Esc で閉じる", escape],
    ],
  ],
  [
    "tooltip",
    "Behavior",
    [
      ["表示する", (page) => page.getByRole("button", { name: "無効にできる" }).hover()],
      ["消える", (page) => page.mouse.move(2, 2)],
    ],
  ],
  [
    "dialog",
    "Behavior",
    [
      ["入力欄のある Dialog を開く", press("コメントを追加")],
      ["Esc で閉じる", escape],
      ["確認の Dialog を開く", press("商事を削除")],
      ["Esc で閉じる", escape],
    ],
  ],
  [
    "table",
    "Behavior",
    [
      [
        "横にスクロールし始める",
        (page) =>
          page
            .getByRole("table", { name: "列の固定" })
            .locator("..")
            .evaluate((e) => e.scrollTo(100, 0)),
      ],
      ["行を選択する", (page) => page.getByLabel("INV-0126 を固定した列で選択").click()],
    ],
  ],
];

await check(
  "#root > *",
  async ({ engine, group }) => {
    for (const [part, scene, steps] of SCENES)
      await group(
        part,
        async (page) => {
          await settle(page, 400);
          for (const [title, act] of steps) {
            await page.evaluate(() => (globalThis.renderedParts = []));
            await act(page);
            await settle(page, 600);
            const names = await page.evaluate(() => globalThis.renderedParts);
            const counts = [...new Set(names)].map(
              (name) => `${name} ${names.filter((other) => other === name).length}`,
            );
            console.log(`${engine} ${part}: ${title} 合計 ${names.length}（${counts.join("、")}）`);
          }
        },
        { path: "scripts/hono/hono.html", query: `part=${part}&scene=${scene}` },
      );
  },
  config,
);
