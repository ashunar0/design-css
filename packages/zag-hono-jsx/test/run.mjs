// zag-hono-jsx を、design-css を使わずにブラウザで確かめる。
//   pnpm check:zag-hono              3 つのブラウザ
//   pnpm check:zag-hono webkit       1 つだけ
import { fileURLToPath } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const server = await createServer({
  configFile: false,
  root,
  cacheDir: "node_modules/.vite-test",
  server: { port: 0, fs: { strict: false } },
  // 途中で依存を見つけると、ページが読み込み直される
  optimizeDeps: { noDiscovery: true },
});

let failed = 0;
let total = 0;
const same = (title, actual, expected) => {
  total++;
  if (JSON.stringify(actual) === JSON.stringify(expected)) return;
  failed++;
  console.log(
    `  NG ${title}\n     期待: ${JSON.stringify(expected)}\n     実際: ${JSON.stringify(actual)}`,
  );
};
/** read の結果が expected と同じになるまで待つ */
const until = async (title, read, expected) => {
  const end = Date.now() + 10_000;
  let value;
  do {
    value = await read();
    if (JSON.stringify(value) === JSON.stringify(expected)) break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  } while (Date.now() < end);
  same(title, value, expected);
};

const EXPECTED = {
  開始と終了: ["entry", "start", "busy", "stop", "not busy", "exit"],
  本体で読む書き方: ["5", "6", 2],
  computedで読む書き方: ["2", 1],
  signalで渡すprops: ["10", ["step 10"]],
  関数で渡すprops: 6,
  使う側が持つ値: [[2], "1", "7"],
  値がundefinedのprops: 1,
  effectの中でのsend: [1, 2],
  属性の書き換え: [
    "min-width: 10px; opacity: 0.5; color: red;",
    "other b c",
    false,
    "",
    "min-width: 20px; opacity: 0.5; --x: 5px;",
    1,
  ],
  イベントの差し替え: ["前", "後"],
  変換と合成: [
    '{"tabindex":0,"value":"x","aria-expanded":"false","data-open":""}',
    "a b",
    "1",
    ["使う側", "Zag.js"],
  ],
};

/** サーバーの HTML。document がなくても描画でき、最初の属性が入る */
async function checkServer() {
  const { renderSelect } = await server.ssrLoadModule("/test/server.tsx");
  const html = renderSelect();
  same(
    "サーバーの HTML のボタン",
    /<button[^>]*aria-expanded="false"[^>]*>大阪<\/button>/.test(html),
    true,
  );
  same(
    "サーバーの HTML の選択した項目",
    /<li[^>]*aria-selected="true"[^>]*>大阪<\/li>/.test(html),
    true,
  );
}

async function checkUnits(page) {
  await page.goto(new URL("test/index.html", url).href);
  await page.waitForFunction(() => window.cases);
  same("テストの一覧", await page.evaluate(() => Object.keys(window.cases)), Object.keys(EXPECTED));
  for (const [name, expected] of Object.entries(EXPECTED))
    same(name, await page.evaluate((name) => window.cases[name](), name), expected);
}

async function checkExample(page) {
  await page.goto(new URL("example/index.html", url).href);
  const trigger = page.locator("[data-part=trigger]");
  const isOpen = () => trigger.getAttribute("aria-expanded");
  const highlighted = () =>
    page.evaluate(() => document.querySelector("[data-highlighted]")?.textContent ?? null);
  /** ボタンの下に表示されているか */
  const isPlaced = () =>
    page.evaluate(() => {
      const button = document.querySelector("[data-part=trigger]").getBoundingClientRect();
      const list = document.querySelector("[data-part=content]").getBoundingClientRect();
      return (
        Math.abs(list.left - button.left) <= 1 &&
        list.top >= button.bottom &&
        list.top - button.bottom < 20
      );
    });
  await until("例: 最初の文字", () => trigger.textContent(), "選択してください");
  await trigger.click();
  await until("例: 開く", isOpen, "true");
  await until("例: 開いた一覧の位置", isPlaced, true);
  await page.keyboard.press("ArrowDown");
  await until("例: ↓ で候補に移る", highlighted, "東京");
  await page.keyboard.press("ArrowDown");
  await until("例: もう 1 回 ↓", highlighted, "大阪");
  same("例: ↓ のあとの一覧の位置", await isPlaced(), true);
  await page.keyboard.press("Enter");
  await until("例: Enter で選択", () => trigger.textContent(), "大阪");
  await until("例: 選択すると閉じる", isOpen, "false");
  same("例: 使う側に届いた値", await page.locator("output").textContent(), "大阪");
  await page.click("#outside");
  await until("例: 外からの変更", () => trigger.textContent(), "福岡");
  await trigger.click();
  await until("例: もう一度開く", isOpen, "true");
  await until(
    "例: 選択中の項目",
    () => page.locator("[role=option][aria-selected=true]").textContent(),
    "福岡",
  );
  await page.keyboard.press("Escape");
  await until("例: Esc で閉じる", isOpen, "false");
}

await server.listen();
const url = server.resolvedUrls.local[0];
try {
  await checkServer();
  const engines = { chromium, firefox, webkit };
  for (const name of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(engines)) {
    console.log(name);
    const browser = await engines[name].launch();
    const page = await browser.newPage();
    page.on("pageerror", (error) => same("エラー", error.message, null));
    page.on(
      "console",
      (message) => message.type() === "error" && same("エラーの出力", message.text(), null),
    );
    await checkUnits(page);
    await checkExample(page);
    await browser.close();
  }
} finally {
  await server.close();
}
console.log(failed ? `${total} 項目のうち ${failed} 項目が失敗` : `${total} 項目とも通過`);
process.exit(failed ? 1 : 0);
