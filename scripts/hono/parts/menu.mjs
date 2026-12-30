// Menu の操作
import { settle, slowFrames } from "../../lib/check.mjs";
import { button, focused, hold, isFocused, open } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  const visible = (page, role) => page.locator(`[role="${role}"]`).filter({ visible: true });
  const item = (page, name) =>
    page.locator('[role^="menuitem"]').filter({ visible: true }).getByText(name, { exact: true });
  /** 開いているメニューの数と、強調している項目 */
  const state = async (page) => [
    await visible(page, "menu").count(),
    await page
      .locator('[role^="menuitem"][data-highlighted]')
      .filter({ visible: true })
      .allInnerTexts()
      .then((all) => all.map((text) => text.trim())),
  ];
  /** 開いたメニューにフォーカスが移るまで待つ。Zag.js は次のフレームで移す。その前のキーは、親のメニューに届く */
  const inside = (page, trigger) =>
    soon(
      `「${trigger}」のメニューにフォーカスがある`,
      () =>
        page.evaluate(() =>
          document
            .getElementById(document.activeElement.getAttribute("aria-labelledby"))
            ?.innerText.trim(),
        ),
      trigger,
    );
  const text = (page, id) => page.getByTestId(id).innerText();
  /** 開いて、一覧にフォーカスが移るまで待つ */
  const openMenu = async (page, name, key = "Enter") => {
    await button(page, name).focus();
    await page.keyboard.press(key);
    await soon(
      `「${name}」: 開くと、一覧にフォーカスが移る`,
      () => page.evaluate(() => document.activeElement.role),
      "menu",
    );
  };

  await group("Menu の開閉", "Behavior", async (page) => {
    const trigger = button(page, "操作");
    await trigger.click();
    await soon("クリックで開く。強調はない", () => state(page), [1, []]);
    equal("ボタンの状態", await trigger.getAttribute("aria-expanded"), "true");
    await soon(
      "一覧にフォーカスが移る",
      () => page.evaluate(() => document.activeElement.role),
      "menu",
    );
    await page.keyboard.press("Escape");
    await soon(
      "Esc で閉じ、ボタンにフォーカスが戻る",
      async () => [await state(page), await isFocused(trigger)],
      [[0, []], true],
    );
    await trigger.click();
    await soon("開き直す", () => state(page), [1, []]);
    await trigger.click();
    await soon("もう一度押すと閉じる", () => state(page), [0, []]);
    await trigger.click();
    await soon("また開く", () => state(page), [1, []]);
    await button(page, "外側").click();
    // Safari では、ボタンを押してもフォーカスが移らない
    await soon(
      "外側を押すと閉じ、押した所にフォーカスが残る",
      async () => [await state(page), await focused(page)],
      [[0, []], page.context().browser().browserType().name() === "webkit" ? "body" : "外側"],
    );
    equal("開閉の通知は 1 回ずつ", await text(page, "log"), "開閉開閉開閉");
  });

  await group("Menu のキーボード", "Behavior", async (page) => {
    await openMenu(page, "操作");
    await soon("Enter で開くと、最初の項目を強調する", () => state(page), [1, ["コピー"]]);
    for (const [key, name] of [
      ["ArrowDown", "数える 0"],
      ["End", "Paste"],
      ["ArrowUp", "Print"],
      ["Home", "コピー"],
    ]) {
      await page.keyboard.press(key);
      await soon(`${key} で「${name}」に移る（無効な項目は飛ばす）`, () => state(page), [
        1,
        [name],
      ]);
    }
    await page.keyboard.press("p");
    await soon("文字で移る", () => state(page), [1, ["Print"]]);
    await page.keyboard.press("a");
    await page.keyboard.press("Enter");
    await soon(
      "選択すると閉じ、onSelect を呼び、ボタンに戻る",
      async () => [
        await state(page),
        (await text(page, "ran")) !== "",
        await isFocused(button(page, "操作")),
      ],
      [[0, []], true, true],
    );
    await openMenu(page, "操作", "ArrowUp");
    await soon("↑ で開くと、最後の項目を強調する", () => state(page), [1, ["Paste"]]);
    await page.keyboard.press("Escape");
    await soon("閉じる", () => state(page), [0, []]);
    await button(page, "操作").focus();
    await hold(page);
    await soon("Enter を押し続けても、開いたままにする", () => state(page), [1, ["コピー"]]);
  });

  await group("Menu の選択", "Behavior", async (page) => {
    await button(page, "操作").click();
    await settle(page);
    await item(page, "無効").click({ force: true });
    await settle(page);
    equal(
      "無効な項目は、押しても何も起きない",
      [await state(page), await text(page, "ran")],
      [[1, []], ""],
    );
    for (const count of ["1", "2", "3"]) {
      await item(page, `数える ${count - 1}`).click();
      await soon(
        `開いたまま ${count} 回目を選ぶ。最新の onSelect を呼ぶ`,
        async () => [await text(page, "count"), (await state(page))[0]],
        [count, 1],
      );
    }
    await item(page, "コピー").click();
    await soon(
      "項目を押すと閉じる",
      async () => [(await state(page))[0], await text(page, "ran")],
      [0, "コピー"],
    );
    equal("Root の onSelect も呼ぶ", await text(page, "log"), "開[count][count][count][copy]閉");
    await soon("ボタンにフォーカスが戻る", () => isFocused(button(page, "操作")), true);
  });

  await group("入れ子の Menu", "Nested", async (page) => {
    await openMenu(page, "親");
    await page.keyboard.press("ArrowDown");
    await soon("入れ子を開く項目に移る", () => state(page), [1, ["共有"]]);
    await page.keyboard.press("ArrowRight");
    await soon("→ で開き、最初の項目に移る", () => state(page), [2, ["共有", "メール"]]);
    await inside(page, "共有");
    await page.keyboard.press("ArrowDown");
    await soon("さらに中の項目に移る", () => state(page), [2, ["共有", "その他"]]);
    await page.keyboard.press("ArrowRight");
    await soon("3 段目を開く", () => state(page), [3, ["共有", "その他", "リンク"]]);
    await inside(page, "その他");
    await page.keyboard.press("ArrowLeft");
    await soon("← で 1 段だけ閉じる", async () => (await state(page))[0], 2);
    await inside(page, "共有");
    await page.keyboard.press("ArrowLeft");
    await soon("もう一度 ← で、親だけになる", async () => (await state(page))[0], 1);
    await inside(page, "親");
    await page.keyboard.press("ArrowDown");
    await soon("親で続けて移れる", () => state(page), [1, ["閉じる"]]);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowRight");
    await soon("開き直す", () => state(page), [2, ["共有", "メール"]]);
    await inside(page, "共有");
    await page.keyboard.press("Enter");
    await soon(
      "中の項目を選ぶと、すべて閉じる",
      async () => [await state(page), await text(page, "ran")],
      [[0, []], "メール"],
    );
    await soon("最初のボタンにフォーカスが戻る", () => isFocused(button(page, "親")), true);
  });

  await group("入れ子の Menu をマウスで開く", "Nested", async (page) => {
    await button(page, "親").click();
    await soon("親を開く", () => state(page), [1, []]);
    await inside(page, "親");
    await item(page, "開く").hover();
    await item(page, "共有").hover();
    await soon("重ねると開く", async () => (await state(page))[0], 2);
    await inside(page, "共有");
    await item(page, "メール").hover();
    await soon("中に移ると強調する", () => state(page), [2, ["共有", "メール"]]);
    await item(page, "メール").click();
    await soon(
      "選ぶと、すべて閉じる",
      async () => [(await state(page))[0], await text(page, "ran")],
      [0, "メール"],
    );
  });

  await group("入れ子の Menu の最初の位置", "Nested", async (page) => {
    // Zag.js は、表示した次のフレームで位置を決める。その間を長くして、マウスが重ならないことを確かめる
    await page.evaluate(() => {
      window.first = [];
      const show = HTMLElement.prototype.showPopover;
      HTMLElement.prototype.showPopover = function (...args) {
        show.apply(this, args);
        window.first.push(this.getBoundingClientRect().bottom <= 0);
      };
    });
    await slowFrames(page, 300);
    /** 位置が決まった項目の中心。決まるまでは画面の外にある */
    const center = async (name) => {
      await soon(
        `「${name}」の位置が決まる`,
        async () => (await item(page, name).boundingBox())?.y > 0,
        true,
      );
      const { x, y, width, height } = await item(page, name).boundingBox();
      return [x + width / 2, y + height / 2];
    };
    await button(page, "親").click();
    const [x, y] = await center("共有");
    await page.mouse.move(x, y);
    await soon("重ねると開く", async () => (await state(page))[0], 2);
    // 親の位置を引き継いでいると、「共有」の上に「その他」が重なる
    await page.mouse.move(x + 1, y);
    await page.mouse.move(...(await center("メール")));
    await soon("中に移ると強調する", () => state(page), [2, ["共有", "メール"]]);
    equal("位置が決まるまで、画面の外に置く", await page.evaluate(() => window.first), [
      true,
      true,
    ]);
  });

  await group("入れ子の Menu を、動かしてから開き直す", "Nested", async (page) => {
    const center = async (name) => {
      await soon(
        `「${name}」の位置が決まる`,
        async () => (await item(page, name).boundingBox())?.y > 0,
        true,
      );
      const { x, y, width, height } = await item(page, name).boundingBox();
      return [x + width / 2, y + height / 2];
    };
    await button(page, "親").click();
    const from = await center("共有");
    await page.mouse.move(...from);
    const to = await center("その他");
    await page.mouse.move(900, 800);
    for (let count = 0; count < 3 && (await state(page))[0]; count++) {
      await page.keyboard.press("Escape");
      await settle(page);
    }
    await soon("閉じる", async () => (await state(page))[0], 0);
    // 前の「その他」の場所に、今度の「共有」が来るようにする。前の位置が残っていると、マウスの下に「その他」が出る
    await page.evaluate(
      ([x, y]) => (document.body.style.padding = `${y}px 0 0 ${x}px`),
      [to[0] - from[0], to[1] - from[1]],
    );
    await slowFrames(page, 300);
    await button(page, "親").click();
    const [x, y] = await center("共有");
    await page.mouse.move(x, y);
    await soon("重ねると開く", async () => (await state(page))[0], 2);
    await page.mouse.move(x + 1, y);
    await page.mouse.move(...(await center("メール")));
    await soon("中に移ると強調する", () => state(page), [2, ["共有", "メール"]]);
  });

  await group("Menu のチェックとラジオ", "Options", async (page) => {
    const checked = () =>
      page
        .locator('[role^="menuitem"]')
        .evaluateAll((all) =>
          all.map((e) => [e.innerText.trim(), e.getAttribute("aria-checked")].join(":")),
        );
    await button(page, "表示").click();
    await item(page, "枠線").click();
    await soon(
      "チェックを付ける。開いたまま",
      async () => [await checked(), (await state(page))[0]],
      [["枠線:true", "名前:true", "日付:false"], 1],
    );
    await item(page, "日付").click();
    await soon("ラジオを選ぶ", checked, ["枠線:true", "名前:false", "日付:true"]);
    await item(page, "枠線").click();
    await soon("チェックを外す", checked, ["枠線:false", "名前:false", "日付:true"]);
    equal(
      "印が選択に合う",
      await page
        .locator('[data-part="item-indicator"]')
        .evaluateAll((all) => all.map((e) => e.dataset.state)),
      ["unchecked", "unchecked", "checked"],
    );
  });

  await group("Menu と Dialog", "Places", async (page) => {
    await openMenu(page, "行の操作");
    await page.keyboard.press("Enter");
    await soon(
      "項目から Dialog を開く",
      async () => [await open(page).count(), (await state(page))[0]],
      [1, 0],
    );
    await openMenu(page, "中の操作");
    await soon("Dialog の中で開く", () => state(page), [1, ["中の項目"]]);
    await page.keyboard.press("Escape");
    await soon(
      "Esc は Menu だけを閉じる",
      async () => [await open(page).count(), (await state(page))[0]],
      [1, 0],
    );
    await openMenu(page, "中の操作");
    await page.keyboard.press("Enter");
    await soon("中の項目を選ぶ", async () => [await text(page, "ran"), await open(page).count()], [
      "中",
      1,
    ]);
    await settle(page);
    await page.keyboard.press("Escape");
    await soon(
      "Dialog を閉じると、Menu のボタンに戻る",
      async () => [await open(page).count(), await focused(page)],
      [0, "行の操作"],
    );
  });

  await group("Menu の値を持つ", "Places", async (page) => {
    const contents = () => page.locator('[data-scope="menu"][data-part="content"]').count();
    const before = await contents();
    await button(page, "外から開く").click();
    await soon(
      "外から開く。lazyMount の中身を描く",
      async () => [(await state(page))[0], (await contents()) - before],
      [1, 1],
    );
    await page.keyboard.press("Escape");
    await soon(
      "Esc で閉じ、unmountOnExit で中身が消える",
      async () => [(await state(page))[0], (await contents()) - before],
      [0, 0],
    );
    await button(page, "項目を追加").click();
    await openMenu(page, "値を持つ");
    await soon("最初の項目を強調する", () => state(page), [1, ["一"]]);
    await page.keyboard.press("End");
    await soon("足した項目に移る", () => state(page), [1, ["二"]]);
    await page.keyboard.press("Enter");
    await soon("足した項目を選ぶ", async () => [await text(page, "ran"), (await state(page))[0]], [
      "二",
      0,
    ]);
    await button(page, "開くのを断る").click();
    await settle(page);
    equal(
      "開くのを断ると、開かない",
      [(await state(page))[0], await button(page, "開くのを断る").getAttribute("aria-expanded")],
      [0, "false"],
    );
  });
}
