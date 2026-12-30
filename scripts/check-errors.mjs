// focusFirstInvalid が、エラーのある最初の欄にフォーカスを移すことを、確認画面で確かめる。
//   pnpm check:errors            3 つのブラウザを同時に動かす
//   pnpm check:errors chromium   1 つだけ動かす
//   pnpm check:errors:load       ブラウザの負荷が高いときの動作だけを確かめる
import { check, settle } from "./lib/check.mjs";

await check("#focus-invalid", async ({ group, same }) => {
  const form = (page) => page.locator("#focus-invalid form");
  /** フォーカスのある欄の名前と、欄とラベルがヘッダーに隠れずに見えているか */
  const focused = (page) =>
    page.evaluate(() => {
      const element = document.activeElement;
      const field = element.closest('[data-scope="field"]');
      const label =
        field?.querySelector('[data-scope="field"][data-part="label"]') ?? element.labels?.[0];
      const top = document.querySelector(".header").getBoundingClientRect().bottom;
      const visible = [element, label].every((e) => {
        const box = e?.getBoundingClientRect();
        return box && box.top >= top && box.bottom <= innerHeight;
      });
      return `${label?.innerText ?? element.localName}${visible ? "" : "（隠れている）"}`;
    });
  /** フォーカスが移った順番を記録する */
  const record = (page) =>
    page.evaluate(() => {
      window.moves = [];
      document.addEventListener("focusin", (event) => {
        const field = event.target.closest('[data-scope="field"]');
        window.moves.push(
          (field?.querySelector('[data-part="label"]') ?? event.target.labels?.[0] ?? event.target)
            .innerText,
        );
      });
    });
  /** 送信ボタンへの移動は除く。Safari は、ボタンを押してもフォーカスを移さない */
  const moves = (page) =>
    page.evaluate(() => window.moves.splice(0).filter((name) => name !== "申請"));
  const submit = async (page) => {
    const button = form(page).getByRole("button", { name: "申請" });
    await button.scrollIntoViewIfNeeded();
    await button.click();
  };
  /**
   * その欄に移るまで待ち、そのあとに続けて移らないことも確かめるために、少し待つ。
   * 決まった時間だけ待つと、負荷が高いときに、移る前に調べてしまう。移らなければ、時間切れのあとの比較で失敗する
   */
  const waitForFocus = async (page, name) => {
    for (const end = Date.now() + 10_000; Date.now() < end && (await focused(page)) !== name;)
      await page.waitForTimeout(50);
    await settle(page, 300);
  };
  const textbox = (page, name) => form(page).getByRole("textbox", { name, exact: true });

  /** 上の欄から順に直していく。直した欄には、画面が更新されるまで前回のエラーが残っている */
  const steps = [
    ["件名", (page) => textbox(page, "件名").fill("出張")],
    ["内容", (page) => textbox(page, "内容").fill("打ち合わせ")],
    [
      "勘定科目",
      async (page) => {
        await form(page).getByRole("combobox", { name: "勘定科目" }).click();
        await form(page).getByRole("option", { name: "旅費交通費" }).click();
      },
    ],
    [
      "負担部署",
      async (page) => {
        await form(page).getByRole("combobox", { name: "負担部署" }).click();
        await form(page).getByRole("option", { name: "営業部" }).click();
      },
    ],
    [
      "利用日",
      async (page) => {
        await textbox(page, "利用日").fill("12/28");
        await textbox(page, "利用日").blur();
      },
    ],
    ["利用金額", (page) => textbox(page, "利用金額").fill("1,200")],
    ["精算方法", (page) => form(page).getByRole("radio", { name: "現金" }).check()],
    [
      "経費規程に同意",
      (page) => form(page).getByRole("checkbox", { name: "経費規程に同意" }).check(),
    ],
    ["上長に通知", (page) => form(page).getByRole("switch", { name: "上長に通知" }).check()],
  ];

  // 時間がかかるので、高負荷の確認は別に動かす
  const load = process.argv.includes("--load");
  for (const mode of ["画面", "サーバー", "useActionState"])
    await group(`${mode}${load ? "（高負荷）" : ""}`, async (page) => {
      page.setDefaultTimeout(15_000);
      await page.locator("#focus-invalid").getByRole("radio", { name: mode }).check();
      await record(page);
      for (const [name, fix] of steps) {
        // 100ms のうち 80ms は、ほかの処理でブラウザが止まっている状態にする
        if (load)
          await page.evaluate(() => {
            window.load = setInterval(() => {
              const end = performance.now() + 80;
              while (performance.now() < end);
            }, 100);
          });
        await moves(page);
        await submit(page);
        await waitForFocus(page, name);
        same(`${name}に移る`, [await focused(page), await moves(page)], [name, [name]]);
        if (load) await page.evaluate(() => clearInterval(window.load));
        await fix(page);
        // Select は、選択したあとにボタンへフォーカスを戻す
        await settle(page, 100);
      }
      await moves(page);
      await submit(page);
      await settle(page, 700);
      same("エラーがなければ動かさない", await moves(page), []);
    });

  if (load) return;

  await group("反映が遅れたとき", async (page) => {
    await page.evaluate(async () => {
      const { focusFirstInvalid } =
        await import("/packages/core/src/functions/focus-first-invalid.ts");
      const box = document.createElement("div");
      box.innerHTML =
        '<input id="a" aria-label="a"><input id="b" aria-label="b"><input id="c" aria-label="c" disabled>';
      document.querySelector("main").prepend(box);
      window.box = box;
      window.focusFirstInvalid = focusFirstInvalid;
    });
    /** エラーの欄を before にして呼び、移ったあとに after に変える */
    // 移り直すのは 1 秒以内なので、負荷が高くても間に合うように、画面の中で続けて行う
    const run = (before, after, key) =>
      page.evaluate(
        async ([before, after, key]) => {
          const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
          const mark = (ids) => {
            for (const input of box.children) input.ariaInvalid = String(ids.includes(input.id));
          };
          document.activeElement.blur();
          mark(before);
          focusFirstInvalid(box);
          // 次のフレームのあとに移る。負荷が高いとフレームが遅れるので、時間だけで待たない
          for (let count = 0; count < 2; count++)
            await new Promise((resolve) => requestAnimationFrame(resolve));
          await wait(200);
          const first = document.activeElement.id;
          if (key)
            document.activeElement.dispatchEvent(
              new KeyboardEvent("keydown", { key, bubbles: true }),
            );
          mark(after);
          await wait(100);
          return [first, document.activeElement.id];
        },
        [before, after, key],
      );
    same("前回のエラーが消えたら、次の欄に移り直す", await run(["a"], ["b"]), ["a", "b"]);
    same("エラーがあとから出ても移る", await run([], ["b"]), ["", "b"]);
    same("入力を始めたあとは移らない", await run(["a"], ["b"], "x"), ["a", "a"]);
    same("無効な欄は飛ばす", await run(["c"], ["c"]), ["", ""]);
    same("エラーの欄がなければ動かさない", await run([], []), ["", ""]);
  });

  await group(
    "ブラウザの幅が狭いとき",
    async (page) => {
      await submit(page);
      await waitForFocus(page, "件名");
      same("ラベルも見える位置までスクロールする", await focused(page), "件名");
    },
    { viewport: { width: 390, height: 700 } },
  );
});
