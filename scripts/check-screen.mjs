// 見本の画面（請求書の一覧と編集）を、キーボードだけで操作できることを確かめる。
//   pnpm check:screen            3 つのブラウザを同時に動かす
//   pnpm check:screen chromium   1 つだけ動かす
import { check, settle } from "./lib/check.mjs";

await check(".invoices", async ({ engine, group, same }) => {
  // Mac の Safari は、標準では Tab でボタンに移動しない。Playwright の WebKit も同じ
  const TAB = engine === "webkit" ? "Alt+Tab" : "Tab";
  const focused = (page) =>
    page.evaluate(() => {
      const element = document.activeElement;
      if (element === document.body) return "body";
      return (
        element.getAttribute("aria-label") ??
        element.labels?.[0]?.innerText ??
        element.innerText
      )
        .replace(/必須$/, "")
        .trim();
    });
  /** 名前が一致する要素にフォーカスが移るまで Tab を押す */
  const tabTo = async (page, name) => {
    for (let count = 0; count < 60; count++) {
      await page.keyboard.press(TAB);
      if ((await focused(page)).startsWith(name)) return;
    }
    throw new Error(`Tab で「${name}」に移動できません（最後の位置: ${await focused(page)}）`);
  };
  const press = async (page, ...keys) => {
    for (const key of keys) {
      await page.keyboard.press(key);
      await settle(page);
    }
  };
  const query = (design) => ({ query: `page=invoices&design=${design}&theme=light` });
  const table = (page) => page.getByRole("table", { name: "請求書" });
  const ids = (page) => table(page).getByRole("rowheader").allInnerTexts();
  const status = (page) => page.locator(".toolbar [role=status]").innerText();
  const tags = (page) =>
    page
      .getByRole("group", { name: "絞り込みの条件" })
      .locator('[data-part="root"]')
      .allInnerTexts();
  const toast = (page, text) => page.locator('[data-scope="toast"]').getByText(text).waitFor();
  const dialog = (page) => page.locator("dialog[open]");

  await group(
    "絞り込みから編集と保存まで",
    async (page) => {
      same("最初の件数", [await status(page), (await ids(page)).length], ["96 件", 10]);
      // ステータス
      await tabTo(page, "検索");
      await press(page, TAB);
      await press(page, "Enter");
      await page.locator('[role="listbox"]:focus').waitFor();
      await press(page, "ArrowDown", "Enter");
      await press(page, "Escape");
      const first = await tags(page);
      same("ステータスで絞り込む", first.length, 1);
      // 取引先
      await press(page, TAB);
      // 変換を確定したときと同じように、まとめて入力する
      await page.keyboard.insertText("せいさく");
      await settle(page);
      await press(page, "Enter", "Escape");
      same(
        "取引先で絞り込む",
        (await tags(page)).map((tag) => tag.replace(/\s+/g, " ")).at(-1),
        "取引先 サンプル製作所",
      );
      const count = Number.parseInt(await status(page));
      same("件数が減る", count > 0 && count < 96, true);
      // ステータスの条件を外す
      await tabTo(page, "ステータス「");
      await press(page, "Enter");
      same(
        "Tag を外すと、次の Tag に移る",
        [(await tags(page)).length, await focused(page)],
        [1, "取引先「サンプル製作所」を外す"],
      );
      // 1 行目を編集する
      const [id] = await ids(page);
      await tabTo(page, `${id} の操作`);
      await press(page, "Enter", "Enter");
      await dialog(page).waitFor();
      same("編集の画面が開く", await dialog(page).getByRole("heading").innerText(), "請求書を編集");
      // 日付を消すと、エラーのある 2 つの欄のうち、先にある請求日に移る
      await tabTo(page, "請求日");
      await press(page, "ControlOrMeta+a", "Backspace");
      await tabTo(page, "金額");
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.type("0");
      await press(page, "Enter");
      same(
        "エラーのある最初の欄に移る",
        [await dialog(page).getByText("請求日を入力してください。").count(), await focused(page)],
        [1, "請求日"],
      );
      await page.keyboard.type("2026-12-01");
      await press(page, TAB, "Enter");
      const calendar = dialog(page).getByRole("application", { name: "カレンダー" });
      await calendar.locator(":focus").waitFor();
      await press(page, "Escape");
      same(
        "Esc でカレンダーだけが閉じる",
        [await calendar.count(), await dialog(page).count()],
        [0, 1],
      );
      await press(page, "Enter");
      await calendar.locator(":focus").waitFor();
      await press(page, "ArrowRight", "Enter");
      same(
        "カレンダーで翌日を選択",
        await dialog(page).getByRole("textbox", { name: "請求日" }).inputValue(),
        "2026/12/02",
      );
      await tabTo(page, "金額");
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.type("0");
      await press(page, "Enter");
      same(
        "入力エラーを表示し、その欄に移る",
        [
          await dialog(page).getByText("1 以上の整数を入力してください。").count(),
          await focused(page),
        ],
        [1, "金額"],
      );
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.type("123456");
      await tabTo(page, "保存");
      await page.keyboard.press("Enter");
      same(
        "保存中のボタン",
        await dialog(page).getByRole("button", { name: "保存" }).getAttribute("aria-busy"),
        "true",
      );
      await dialog(page).waitFor({ state: "detached" });
      await toast(page, `${id} を保存しました`);
      same(
        "保存した金額を表示する",
        await table(page)
          .getByRole("row", { name: new RegExp(id) })
          .getByText("¥123,456")
          .count(),
        1,
      );
      await settle(page);
      same("閉じると、操作のボタンに戻る", await focused(page), `${id} の操作`);
    },
    query("hisui"),
  );

  await group(
    "保存や削除で行が消えたときのフォーカス",
    async (page) => {
      /** 1 行目の編集の画面で欄を変えて保存する */
      const edit = async (change) => {
        const [id] = await ids(page);
        await table(page)
          .getByRole("button", { name: `${id} の操作` })
          .click();
        await page.getByRole("menuitem", { name: "編集" }).click();
        await change();
        await dialog(page).getByRole("button", { name: "保存" }).click();
        await dialog(page).waitFor({ state: "detached" });
        await settle(page);
        return [(await ids(page)).includes(id), await focused(page)];
      };
      const setDate = (date) => () =>
        dialog(page).getByRole("textbox", { name: "請求日" }).fill(date);
      same("同じページに残る", await edit(setDate("2026/12/27")), [true, "INV-0296 の操作"]);
      same("別のページに移る", await edit(setDate("2026/11/20")), [false, "請求書"]);
      await page.getByRole("combobox", { name: "取引先" }).click();
      await page.getByRole("option").first().click();
      await page.keyboard.press("Escape");
      same(
        "絞り込みの条件から外れる",
        await edit(async () => {
          await dialog(page).getByRole("combobox", { name: "取引先" }).click();
          await page.getByRole("option").last().click();
        }),
        [false, "請求書"],
      );
      await table(page).getByRole("checkbox").nth(1).check();
      await page.getByRole("button", { name: "一括削除" }).click();
      await dialog(page).getByRole("button", { name: "削除" }).click();
      await dialog(page).waitFor({ state: "detached" });
      await settle(page);
      same("一括削除で、開いたボタンが無効になる", await focused(page), "請求書");
    },
    query("hisui"),
  );

  await group(
    "削除と取り消し",
    async (page) => {
      const [first, second] = await ids(page);
      await table(page)
        .getByRole("button", { name: `${first} の操作` })
        .focus();
      await press(page, "Enter", "End", "Enter");
      await dialog(page).waitFor();
      same(
        "確認の文",
        await dialog(page).getByRole("heading").innerText(),
        `請求書 ${first} を削除しますか？`,
      );
      same("最初のフォーカスはキャンセル", await focused(page), "キャンセル");
      await press(page, TAB, "Enter");
      await dialog(page).waitFor({ state: "detached" });
      await toast(page, `${first} を削除しました`);
      await settle(page);
      same(
        "一覧から消え、見出しに移る",
        [(await ids(page))[0], await status(page), await focused(page)],
        [second, "95 件", "請求書"],
      );
      await page.getByRole("button", { name: "元に戻す" }).press("Enter");
      await settle(page);
      same("元に戻す", [(await ids(page))[0], await status(page)], [first, "96 件"]);
    },
    query("kohaku"),
  );

  await group(
    "選択と一括操作",
    async (page) => {
      await table(page).getByRole("checkbox", { name: "このページの請求書をすべて選択" }).focus();
      await press(page, "Space");
      same(
        "ページのすべての行を選択",
        [await status(page), await table(page).locator("tr[data-selected]").count()],
        ["10 件を選択中", 10],
      );
      await page.getByRole("button", { name: "一括削除" }).press("Enter");
      await dialog(page).waitFor();
      same(
        "一括削除の確認",
        await dialog(page).getByRole("heading").innerText(),
        "10 件の請求書を削除しますか？",
      );
      await press(page, "Escape");
      await dialog(page).waitFor({ state: "detached" });
      same(
        "Esc でキャンセル",
        [await status(page), await focused(page)],
        ["10 件を選択中", "一括削除"],
      );
      const drafts = await table(page).getByText("下書き").count();
      await page.getByRole("button", { name: "一括送付" }).press("Enter");
      await toast(page, `${drafts} 件の請求書を送付しました`);
      same(
        "一括送付は下書きだけを送付し、見出しに移る",
        [await table(page).getByText("下書き").count(), await status(page), await focused(page)],
        [0, "96 件", "請求書"],
      );
      await page.getByRole("button", { name: "3 ページ目" }).press("Enter");
      same("ページを移動しても、押した番号にフォーカスが残る", await focused(page), "3 ページ目");
      await table(page).getByRole("checkbox").nth(1).press("Space");
      await page.getByRole("button", { name: "次のページ" }).press("Enter");
      same(
        "ページを移動すると選択を解除",
        [await status(page), await focused(page)],
        ["96 件", "次のページ"],
      );
    },
    query("template"),
  );

  await group(
    "該当なしと条件のクリア",
    async (page) => {
      await page.getByRole("searchbox", { name: "検索" }).focus();
      await page.keyboard.type("存在しない取引先");
      await settle(page);
      same(
        "該当なし",
        [await status(page), await table(page).getByText("該当する請求書はありません").count()],
        ["0 件", 1],
      );
      same(
        "ページは横にはみ出さない",
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
    },
    { ...query("sample"), viewport: { width: 390, height: 844 } },
  );
});
