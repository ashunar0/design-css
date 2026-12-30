// Progress と Steps を、確認画面で確かめる。
//   pnpm check:progress            3 つのブラウザを同時に動かす
//   pnpm check:progress chromium   1 つだけ動かす
import { check, settle } from "./lib/check.mjs";

await check("#progress", async ({ group, same }) => {
  const item = (page, title) => page.locator("#progress .item").filter({ hasText: title });
  const bar = (page, name) => page.getByRole("progressbar", { name, exact: true });
  const values = (locator) =>
    locator.evaluate((e) =>
      ["aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"].map((name) =>
        e.getAttribute(name),
      ),
    );
  // 棒の幅に対する、進んだ分の幅（%）
  const filled = (locator) =>
    locator.evaluate(
      (e) =>
        Math.round(
          (e.firstElementChild.getBoundingClientRect().width / e.getBoundingClientRect().width) *
            1000,
        ) / 10,
    );

  await group("Progress", async (page) => {
    same("名前と値", await values(bar(page, "明細を読み込み中")), ["0", "100", "40", "40%"]);
    same("幅", await filled(bar(page, "明細を読み込み中")), 40);
    same("aria-label で名前を付ける", await bar(page, "添付ファイルの送信").count(), 1);
    same("終わりがわからない処理では、値を渡さない", await values(bar(page, "サーバーに接続中")), [
      "0",
      "100",
      null,
      null,
    ]);
    same(
      "終わりがわからない処理では、数字を表示しない",
      await item(page, "終わりがわからない処理").locator('[data-part="value-text"]').innerText(),
      "",
    );
    same(
      "範囲を超えた値",
      [await values(bar(page, "120 / 100")), await filled(bar(page, "120 / 100"))],
      [["0", "100", "100", "100%"], 100],
    );
    same(
      "0 / 0",
      [await values(bar(page, "0 件中 0 件")), await filled(bar(page, "0 件中 0 件"))],
      [["0", "0", "0", "0%"], 0],
    );
    same("小数", await values(bar(page, "営業部の構成比")), ["0", "100", "58.2", "58.2%"]);
    const bars = item(page, "表の中").getByRole("progressbar");
    same(
      "表の中では、棒の位置と長さがそろう",
      await bars.evaluateAll(
        (all) => new Set(all.map((e) => `${e.getBoundingClientRect().left} ${e.offsetWidth}`)).size,
      ),
      1,
    );
    same(
      "数字は棒の右",
      await item(page, "表の中")
        .locator('[data-part="value-text"]')
        .first()
        .evaluate(
          (e) =>
            e.getBoundingClientRect().left >
            e.parentElement.querySelector('[role="progressbar"]').getBoundingClientRect().right,
        ),
      true,
    );

    await item(page, "組み立てる書き方").getByRole("button").click();
    await settle(page);
    const sent = bar(page, "請求書の取り込み");
    same(
      "数字の文を変える",
      [await values(sent), await filled(sent)],
      [["0", "10", "4", "10 件中 4 件"], 40],
    );
  });

  const motion = (page) =>
    bar(page, "サーバーに接続中").evaluate((e) => {
      const range = e.firstElementChild;
      const [animation] = range.getAnimations();
      return [animation?.animationName, animation?.playState, range.offsetWidth === e.offsetWidth];
    });
  await group(
    "動き",
    async (page) => {
      same("終わりがわからない処理は、短い帯が動く", await motion(page), [
        "ui-progress-slide",
        "running",
        false,
      ]);
    },
    { reducedMotion: "no-preference" },
  );
  await group(
    "視差効果を減らす設定",
    async (page) => {
      same("横に動かさず、濃さだけを変える", await motion(page), [
        "ui-progress-fade",
        "running",
        true,
      ]);
    },
    { reducedMotion: "reduce" },
  );
  await group(
    "ハイコントラスト表示",
    async (page) => {
      const colors = await bar(page, "明細を読み込み中").evaluate((e) => [
        getComputedStyle(e).outlineStyle,
        getComputedStyle(e.firstElementChild).backgroundColor !==
          getComputedStyle(e).backgroundColor,
      ]);
      same("棒の範囲と、進んだ分がわかる", colors, ["solid", true]);
    },
    { forcedColors: "active" },
  );

  const steps = (page, title) => page.locator("#steps .item").filter({ hasText: title });
  /** フォーカスのある中身の、読み上げの名前 */
  const focused = async (page) => {
    for (const name of ["ファイル選択", "内容確認", "取り込み完了"]) {
      const content = page.getByRole("group", { name, exact: true });
      if ((await content.count()) && (await content.evaluate((e) => e === document.activeElement)))
        return name;
    }
    return page.evaluate(
      () => document.activeElement.dataset.part ?? document.activeElement.tagName,
    );
  };

  await group("Steps", async (page) => {
    const lists = steps(page, "段階の表示").getByRole("list");
    const state = (list) =>
      list
        .getByRole("listitem")
        .evaluateAll((all) =>
          all.map((e) => [
            e.querySelector('[aria-current="step"]') !== null,
            e.innerText.replace(/\s+/g, " "),
          ]),
        );
    same("最初の段階", await state(lists.nth(0)), [
      [true, "1 ファイル選択"],
      [false, "2 内容確認"],
      [false, "3 完了"],
    ]);
    same("完了した段階は、読み上げ用の文を足す", await state(lists.nth(1)), [
      [false, "1 ファイル選択 完了"],
      [true, "2 内容確認"],
      [false, "3 完了"],
    ]);
    same(
      "すべて完了",
      (await state(lists.nth(2))).map(([current]) => current),
      [false, false, false],
    );
    same(
      "表示だけのときは、ボタンにしない",
      await steps(page, "段階の表示").getByRole("button").count(),
      0,
    );

    const flow = steps(page, "段階ごとの中身");
    const next = flow.getByRole("button", { name: "次へ" });
    await next.click();
    await settle(page);
    same("「次へ」を押すと、新しい中身にフォーカスを移す", await focused(page), "内容確認");
    same("前の中身は隠す", await next.isVisible(), false);
    await flow.getByRole("button", { name: "取り込む" }).focus();
    await page.keyboard.press("Enter");
    await settle(page);
    same("押したボタンが消えても、フォーカスを移す", await focused(page), "取り込み完了");
    await flow.getByRole("button", { name: "続けて取り込む" }).click();
    await settle(page);
    same("前の段階に戻る", await focused(page), "ファイル選択");

    // 長い画面の下端で押した場合
    await flow
      .locator('[data-part="content"]')
      .evaluateAll((all) => all.forEach((e) => (e.style.minHeight = "2000px")));
    await next.evaluate((e) => (e.parentElement.style.marginTop = "1800px"));
    await next.click();
    await settle(page);
    same(
      "段階の一覧が見える位置までスクロールする",
      await flow.getByRole("list").evaluate((e) => {
        const { top, bottom } = e.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight;
      }),
      true,
    );
  });

  await group("Steps を押して移動", async (page) => {
    const flow = steps(page, "押して移動");
    const trigger = (name) => flow.getByRole("button", { name });
    same("一覧の名前", await flow.getByRole("list", { name: "会社の設定" }).count(), 1);
    await trigger("従業員").focus();
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "中身が変わる",
      await flow.getByRole("group").evaluateAll((all) => all.map((e) => e.innerText)),
      ["従業員の入力欄"],
    );
    same("フォーカスは、押した段階に残る", await focused(page), "trigger");
    same("今の段階", await trigger("従業員").getAttribute("aria-current"), "step");
    same("無効な段階は押せない", await trigger("確認").isDisabled(), true);
  });

  await group(
    "Steps のハイコントラスト表示",
    async (page) => {
      const colors = await steps(page, "段階の表示")
        .getByRole("list")
        .nth(1)
        .locator('[data-part="indicator"]')
        .evaluateAll((all) => all.map((e) => getComputedStyle(e).backgroundColor));
      same(
        "今の段階だけ、背景の色が違う",
        [colors[1] === colors[0], colors[1] === colors[2]],
        [false, false],
      );
    },
    { forcedColors: "active" },
  );
});
