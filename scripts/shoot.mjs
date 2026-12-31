// 確認画面を、4 つのデザイン × light・dark × パソコンの幅・390px で撮影する。画像は .shots/ に置く（コミットしない）。
//   pnpm shoot before   変更する前に撮影する
//   pnpm shoot          撮影する。変更前の画像があれば比べて、違いのある画像だけを .shots/diff.html に並べる
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { compareShots } from "./lib/compare-shots.mjs";

const BEFORE = ".shots/before";
const AFTER = ".shots/demo";
const OUT = process.argv[2] === "before" ? BEFORE : AFTER;
// 見本を減らしたときに、前に撮影した画像が残らないようにする
rmSync(OUT, { recursive: true, force: true });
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

// 1 つのブラウザに集めると撮影が順番待ちになるので、幅ごとに分ける。
// コンテキストは使い回し、読み込んだファイルのキャッシュを効かせる
const contexts = {};
for (const width of [1280, 390]) {
  const browser = await chromium.launch();
  contexts[width] = await browser.newContext({ viewport: { width, height: 844 } });
  // カレンダーの「今日」の印が、撮影した日によって変わらないようにする
  await contexts[width].clock.setFixedTime("2026-12-28T09:00:00+09:00");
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

async function open(name, { width, design, theme }, query) {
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
  const capture = async (file, options) => {
    await settle(page);
    await page.screenshot({ path: `${OUT}/${name}${file}.png`, ...options });
  };
  await page.goto(`${base}?page=${query}&design=${design}&theme=${theme}`);
  // 開閉の途中の描画が残ると、位置が 1px ずれることがある
  await page.addStyleTag({
    content: "* { --ui-duration-fast: 0ms !important; --ui-duration-md: 0ms !important; }",
  });
  await page.evaluate(() => document.fonts.ready);
  await capture("", { fullPage: true });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  if (overflow > 0) {
    failed = true;
    console.error(`${name}: 横に ${overflow}px はみ出しています`);
  }
  return { page, capture };
}

/** 部品の一覧 */
async function shootParts(job) {
  const { theme } = job;
  const { page, capture } = await open(`${job.design}-${theme}-${job.width}`, job, "parts");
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
    ["口座（グループ）", "select"],
    ["入金先（グループ別）", "combobox"],
  ]) {
    const field = page.getByRole("combobox", { name: label });
    await scrollTo(field);
    await field.click();
    await opened(1);
    await capture(`-${file}`);
    await page.keyboard.press("Escape");
    await opened(0);
  }
  // カレンダー
  await scrollTo(button("請求期間 カレンダーを開く"));
  await button("請求期間 カレンダーを開く").click();
  await opened(1);
  await page.locator("[data-focus]:focus").waitFor();
  await capture("-calendar");
  await page.keyboard.press("Escape");
  await opened(0);
  // Menu は、入れ子の Menu まで開く。2 つ目は画面と別のテーマの範囲
  for (const [label, file] of [
    ["請求書の操作", "menu"],
    [`${other} の操作`, "menu-theme"],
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
    await capture(`-${file}`);
    while ((await page.locator('[role="menu"]:popover-open').count()) > 0) {
      await page.keyboard.press("Escape");
      await settle(page);
    }
  }
  for (const [label, file] of [
    ["締め日の説明", "popover"],
    ["絞り込み", "popover-form"],
    [`${other} の絞り込み`, "popover-theme"],
  ]) {
    await scrollTo(button(label));
    await button(label).click();
    await opened(1);
    await capture(`-${file}`);
    await page.keyboard.press("Escape");
    await opened(0);
  }
  for (const [label, file] of [
    ["編集", "tooltip"],
    ["再計算", "tooltip-long"],
    [`${other} の編集`, "tooltip-theme"],
  ]) {
    // 同じ名前のボタンが、ほかの見本にもある
    const trigger = page
      .locator("section", { has: page.getByRole("heading", { name: "Tooltip", exact: true }) })
      .getByRole("button", { name: label, exact: true });
    await scrollTo(trigger);
    await trigger.hover();
    await opened(1);
    await capture(`-${file}`);
    await page.mouse.move(0, 0);
    await opened(0);
  }
  for (const [index, title] of [
    "通知設定を編集",
    "請求書を削除",
    "取引先を編集",
    "利用規約を表示",
  ].entries()) {
    const dialog = page.locator("dialog[open]");
    await page.getByRole("button", { name: title }).click();
    await dialog.waitFor();
    await capture(`-dialog${index + 1}`);
    if (title === "利用規約を表示") {
      await dialog.evaluate((element) => element.scrollTo(0, 300));
      await capture(`-dialog${index + 1}-scrolled`);
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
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
  await capture("-toast");
  await page.close();
}

/** 見本の画面。条件を指定して行を選択した状態と、入力エラーのある編集の画面 */
async function shootInvoices(job) {
  const { page, capture } = await open(
    `invoices-${job.design}-${job.theme}-${job.width}`,
    job,
    "invoices",
  );
  const choose = async (label, options) => {
    await page.getByRole("combobox", { name: label }).click();
    for (const option of options) await page.getByRole("option", { name: option }).click();
    await page.keyboard.press("Escape");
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
  await capture("-filter", { fullPage: true });
  await page
    .getByRole("button", { name: /の操作$/ })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "編集" }).click();
  await page.getByLabel("金額").fill("0");
  await page.getByRole("button", { name: "保存" }).click();
  await page.getByText("1 以上の整数を入力してください。").waitFor();
  await reset();
  await capture("-edit");
  await page.close();
}

// 同時に開くページは 4 つまで
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await job.shoot(job);
  }),
);

console.log(failed ? "問題があります" : `${OUT} に保存しました`);
if (OUT === AFTER && existsSync(BEFORE)) {
  const html = ".shots/diff.html";
  const page = await contexts[1280].newPage();
  const { total, changed } = await compareShots(page, BEFORE, AFTER, html);
  console.log(`${total} 枚のうち、違いのある画像は ${changed.length} 枚です`);
  if (changed.length > 0) console.log([...changed, `${html} で確認できます`].join("\n"));
}

await Promise.all(Object.values(contexts).map((context) => context.browser().close()));
await server.close();
process.exit(failed ? 1 : 0);
