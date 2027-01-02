// 確認画面を、4 つのデザイン × light・dark × パソコンの幅・390px で撮影する。画像は .shots/ に置く（コミットしない）。
//   pnpm shoot before   変更する前に撮影する
//   pnpm shoot          撮影する。変更前の画像があれば reg-cli で比べて、違いのあるコンポーネントを表示する
//   pnpm shoot view     違いを shot-viewer で表示する。--port と --open を指定できる
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright";
import { compare } from "reg-cli";
import { createServer } from "vite";

const BEFORE = ".shots/before";
const AFTER = ".shots/after";
const DIFF = ".shots/diff";
const REPORT = ".shots/reg.json";

const [mode, ...options] = process.argv.slice(2);
if (mode === "view") {
  const { error, status } = spawnSync("shot-viewer", [REPORT, ...options], { stdio: "inherit" });
  if (error) console.error(`shot-viewer を起動できません: ${error.message}`);
  process.exit(status ?? 1);
}

const OUT = mode === "before" ? BEFORE : AFTER;
// 見本を減らしたときに、前に撮影した画像が残らないようにする。前の比較の結果も、撮り直すと画像と合わなくなる
for (const path of [OUT, DIFF, REPORT]) rmSync(path, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const server = await createServer({ server: { port: 0 }, logLevel: "error" });
await server.listen();
const base = server.resolvedUrls.local[0];
let failed = false;

const jobs = [shootParts, shootInvoices].flatMap((shoot) =>
  ["template", "hisui", "kohaku", "sample"].flatMap((design) =>
    ["light", "dark"].flatMap((theme) =>
      [1280, 390].map((width) => ({ shoot, width, design, theme })),
    ),
  ),
);

const HEIGHT = 844;

// 1 つのブラウザに集めると撮影が順番待ちになるので、幅ごとに分ける。
// コンテキストは使い回し、読み込んだファイルのキャッシュを効かせる
const contexts = {};
for (const width of [1280, 390]) {
  const browser = await chromium.launch();
  contexts[width] = await browser.newContext({ viewport: { width, height: HEIGHT } });
  // カレンダーの「今日」の印が、撮影した日によって変わらないように、Date だけを固定する。
  // Playwright の clock は requestAnimationFrame も置き換えるので、画面の処理とクリックの順番が保証されなくなる
  await contexts[width].addInitScript((now) => {
    globalThis.Date = class extends Date {
      constructor(...args) {
        super(...(args.length > 0 ? args : [now]));
      }
      static now() {
        return now;
      }
    };
  }, Date.parse("2026-12-28T09:00:00+09:00"));
}

// 描画が済み、動いているものが止まるまで待つ。スピナーのように終わらない動きは、毎回同じ画像になるように、決まった時点で止める
const settle = (page) =>
  page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    const moving = () =>
      document
        .getAnimations()
        .filter(
          (a) => a.playState === "running" && a.effect.getComputedTiming().endTime !== Infinity,
        );
    await frame();
    await frame();
    while (moving().length > 0) {
      await Promise.allSettled(moving().map((a) => a.finished));
      await frame();
    }
    for (const animation of document.getAnimations()) {
      if (animation.effect.getComputedTiming().endTime !== Infinity) continue;
      animation.pause();
      animation.currentTime = 300;
    }
    await frame();
  });

/** 画像の名前は「コンポーネント--デザイン-テーマ-幅」。reg-cli で比べた結果を、コンポーネントごとに見る */
async function open({ width, design, theme }, query) {
  const condition = `${design}-${theme}-${width}`;
  const name = `${query} ${condition}`;
  const page = await contexts[width].newPage();
  page.on("console", (message) => {
    if (!["error", "warning"].includes(message.type())) return;
    failed = true;
    console.error(`${name}: ${message.text()}`);
  });
  page.on("pageerror", (error) => {
    failed = true;
    console.error(`${name}: ${error}`);
  });
  const screenshot = (title, options) =>
    page.screenshot({ path: `${OUT}/${title}--${condition}.png`, ...options });
  const capture = async (title, options) => {
    await settle(page);
    await screenshot(title, options);
  };
  // 画面に収まらない範囲を撮ると、Chromium が撮影の間だけ画面を広げ、重なった要素が描画されないことがある。
  // 同じ画像が続くこともあり、撮り直しても防げない。先に画面をページ全体の高さにして、撮影中に広げさせない
  const fitToPage = async (run) => {
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width, height });
    await run();
    await page.setViewportSize({ width, height: HEIGHT });
  };
  await page.goto(`${base}?page=${query}&design=${design}&theme=${theme}`);
  // 開閉の途中の描画が残ると、位置が 1px ずれることがある
  await page.addStyleTag({
    content: "* { --ui-duration-fast: 0ms !important; --ui-duration-md: 0ms !important; }",
  });
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  if (overflow > 0) {
    failed = true;
    console.error(`${name}: 横に ${overflow}px はみ出しています`);
  }
  return { page, capture, screenshot, fitToPage };
}

/** 部品の一覧 */
async function shootParts(job) {
  const { theme } = job;
  const { page, capture, screenshot, fitToPage } = await open(job, "parts");
  // 高さの端数を切り上げる。端数があると、あるコンポーネントの高さを変えたときに、
  // その下のコンポーネントも描画の位置が 1px ずれて、違いとして見つかる
  await page.locator("header.header, main > section").evaluateAll((elements) => {
    for (const element of elements) {
      element.style.boxSizing = "border-box";
      element.style.minHeight = `${Math.ceil(element.getBoundingClientRect().height)}px`;
    }
  });
  // コンポーネントごとに 1 枚。全体を 1 枚にすると、縦に長くて違いを見つけにくい
  await fitToPage(async () => {
    const sections = await page.locator("main > section").evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const title = element.querySelector("h2").textContent.replaceAll(/[^\p{L}\p{N}]+/gu, "-");
        return { title, clip: { x, y: y + scrollY, width, height } };
      }),
    );
    // 縦に長い画面は描画に時間がかかる。撮影の間に画面は変わらないので、待つのは最初の 1 回だけにする
    await settle(page);
    for (const { title, clip } of sections) await screenshot(title, { fullPage: true, clip });
  });
  // 開いている一覧・Popover・Tooltip の数。Toast の入れ物は常に開いているので数えない
  const opened = (count) =>
    page.waitForFunction(
      (count) =>
        document.querySelectorAll(':popover-open:not([data-scope="toast"])').length === count,
      count,
    );
  const scrollTo = (locator) =>
    locator.evaluate((element) =>
      window.scrollTo(0, element.getBoundingClientRect().top + scrollY - 200),
    );
  const button = (label) => page.getByRole("button", { name: label, exact: true });
  const other = theme === "light" ? "dark" : "light";

  // 候補の一覧
  for (const [label, file] of [
    ["口座（グループ）", "Select.開いた状態"],
    ["入金先（グループ別）", "Combobox.開いた状態"],
  ]) {
    const field = page.getByRole("combobox", { name: label });
    await scrollTo(field);
    await field.click();
    await opened(1);
    await capture(file);
    await page.keyboard.press("Escape");
    await opened(0);
  }
  // カレンダー
  await scrollTo(button("請求期間 カレンダーを開く"));
  await button("請求期間 カレンダーを開く").click();
  await opened(1);
  await page.locator("[data-focus]:focus").waitFor();
  await capture("DatePicker.開いた状態");
  await page.keyboard.press("Escape");
  await opened(0);
  // Menu は、入れ子の Menu まで開く。2 つ目は画面と別のテーマの範囲
  for (const [label, file] of [
    ["請求書の操作", "Menu.開いた状態"],
    [`${other} の操作`, "Menu.別のテーマ"],
  ]) {
    await scrollTo(button(label));
    await button(label).click();
    await opened(1);
    await page.locator('[role="menu"]:focus').waitFor();
    for (const key of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowRight"]) {
      await settle(page);
      await page.keyboard.press(key);
    }
    await opened(2);
    await capture(file);
    while ((await page.locator('[role="menu"]:popover-open').count()) > 0) {
      await page.keyboard.press("Escape");
      await settle(page);
    }
  }
  for (const [label, file] of [
    ["締め日の説明", "Popover.開いた状態"],
    ["絞り込み", "Popover.入力欄あり"],
    [`${other} の絞り込み`, "Popover.別のテーマ"],
  ]) {
    await scrollTo(button(label));
    await button(label).click();
    await opened(1);
    await capture(file);
    await page.keyboard.press("Escape");
    await opened(0);
  }
  for (const [label, file] of [
    ["編集", "Tooltip.表示"],
    ["再計算", "Tooltip.長い文"],
    [`${other} の編集`, "Tooltip.別のテーマ"],
  ]) {
    // 同じ名前のボタンが、ほかの見本にもある
    const trigger = page
      .locator("section", { has: page.getByRole("heading", { name: "Tooltip", exact: true }) })
      .getByRole("button", { name: label, exact: true });
    await scrollTo(trigger);
    await trigger.hover();
    await opened(1);
    await capture(file);
    await page.mouse.move(0, 0);
    await opened(0);
  }
  for (const title of ["通知設定を編集", "請求書を削除", "取引先を編集", "利用規約を表示"]) {
    const dialog = page.locator("dialog[open]");
    await page.getByRole("button", { name: title }).click();
    await dialog.waitFor();
    await capture(`Dialog.${title}`);
    if (title === "利用規約を表示") {
      await dialog.evaluate((element) => element.scrollTo(0, 300));
      await capture(`Dialog.${title}（スクロール後）`);
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await settle(page);
  }
  for (const title of [
    "請求書の概要",
    "目次を開く",
    "並び順を変更",
    "変更履歴を表示",
    "経費を登録",
    "個人情報の取り扱いを表示",
  ]) {
    const drawer = page.locator('dialog[open][data-scope="drawer"]');
    await button(title).click();
    await drawer.waitFor();
    await capture(`Drawer.${title}`);
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "detached" });
    await settle(page);
  }
  // Toast は 5 秒表示されるので、最後に撮って、消えるのを待たずにページを閉じる
  // 390px では Toast が次のボタンを隠すので、マウスを使わずに続けて押す
  await page.mouse.move(0, 0);
  await scrollTo(button("元に戻すボタン付き"));
  for (const label of ["成功", "エラー", "元に戻すボタン付き"])
    await button(label).evaluate((element) => element.click());
  await page.waitForFunction(
    () =>
      document.querySelectorAll('[data-scope="toast"][data-part="root"][data-mounted]').length ===
      3,
  );
  await capture("Toast.表示");
  await page.close();
}

/** 見本の画面。条件を指定して行を選択した状態と、入力エラーのある編集の画面 */
async function shootInvoices(job) {
  const { page, capture, fitToPage } = await open(job, "invoices");
  await fitToPage(() => capture("請求書", { fullPage: true }));
  const choose = async (label, options) => {
    const field = page.getByRole("combobox", { name: label });
    await field.click();
    for (const option of options) await page.getByRole("option", { name: option }).click();
    await page.keyboard.press("Escape");
    // フォーカスは、閉じた次のフレームで欄に戻る。その前に次の欄を押すと、あとから戻ってフォーカスを奪う
    await field.and(page.locator('[aria-expanded="false"]:focus')).waitFor();
  };
  await choose("ステータス", ["承認待ち", "入金済み"]);
  await choose("取引先", [/建設/, /商事/]);
  for (const index of [2, 3]) await page.getByRole("checkbox").nth(index).check();
  // スクロールの位置と、マウスが乗る行は、撮影するたびに変わる
  const reset = async () => {
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
  };
  await reset();
  await fitToPage(() => capture("請求書.条件を指定", { fullPage: true }));
  await page
    .getByRole("button", { name: /の操作$/ })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "編集" }).click();
  await page.getByLabel("金額").fill("0");
  await page.getByRole("button", { name: "保存" }).click();
  await page.getByText("1 以上の整数を入力してください。").waitFor();
  await reset();
  await capture("請求書.編集");
  await page.close();
}

/** 変更前の画像と比べ、違いのあるコンポーネントと、違いのある条件の数を表示する */
async function report() {
  const [result] = await once(
    compare({
      actualDir: AFTER,
      expectedDir: BEFORE,
      diffDir: DIFF,
      json: REPORT,
      // 変更がなくても、数画素の色がわずかに変わることがある
      matchingThreshold: 0.05,
      thresholdPixel: 10,
    }),
    "complete",
  );
  const { failedItems, newItems, deletedItems, passedItems } = result;
  const changed = [...failedItems, ...newItems, ...deletedItems];
  const count = (files) => {
    const counts = new Map();
    for (const file of files) {
      const [title] = file.split("--");
      counts.set(title, (counts.get(title) ?? 0) + 1);
    }
    return counts;
  };
  const totals = count([...changed, ...passedItems]);
  const added = count(newItems);
  const deleted = count(deletedItems);
  const lines = [...count(changed)].sort().map(([title, number]) => {
    const notes = [];
    if (added.has(title)) notes.push(`追加 ${added.get(title)}`);
    if (deleted.has(title)) notes.push(`削除 ${deleted.get(title)}`);
    const note = notes.length > 0 ? `（${notes.join("、")}）` : "";
    return `  ${title} ${number} / ${totals.get(title)} 条件${note}`;
  });
  if (lines.length === 0) return console.log("変更前との違いはありません");
  console.log(`違いのあるコンポーネント（${totals.size} 件のうち ${lines.length} 件）`);
  console.log([...lines, "pnpm shoot view で、違いを確認できます"].join("\n"));
}

// 同時に開くページは 4 つまで
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await job.shoot(job);
  }),
);

console.log(failed ? "問題があります" : `${OUT} に保存しました`);
if (OUT === AFTER && existsSync(BEFORE)) await report();

await Promise.all(Object.values(contexts).map((context) => context.browser().close()));
await server.close();
process.exit(failed ? 1 : 0);
