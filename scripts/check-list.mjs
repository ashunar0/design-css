// Table・Pagination・Tag と、Combobox の複数選択の Tag の操作を、確認画面で確かめる。
//   pnpm check:list            3 つのブラウザを同時に動かす
//   pnpm check:list chromium   1 つだけ動かす
import { check, holdUntil, settle, until } from "./lib/check.mjs";

await check("#table", async ({ engine, group, same }) => {
  const focused = (page) =>
    page.evaluate(() => {
      const element = document.activeElement;
      if (element === document.body) return "body";
      return element.getAttribute("aria-label") ?? element.innerText.trim();
    });
  // Mac の Safari は、標準では Tab でボタンに移動しない。Playwright の WebKit も同じ
  const tab = engine === "webkit" ? "Alt+Tab" : "Tab";

  /* ---- Table ---- */
  await group("Table の構造と並べ替え", async (page) => {
    const table = page.getByRole("table", { name: "並べ替えと選択" });
    const ids = () => table.getByRole("rowheader").allInnerTexts();
    const sorted = () =>
      table
        .getByRole("columnheader")
        .evaluateAll((all) =>
          all
            .filter((e) => e.ariaSort)
            .map((e) => `${e.innerText.trim()} ${e.getAttribute("aria-sort")}`),
        );
    same("行の数（見出しを含む）", await table.getByRole("row").count(), 5);
    same("列の見出しの数", await table.getByRole("columnheader").count(), 6);
    same(
      "セルは行の見出しと結び付く",
      await table
        .getByRole("row", { name: /INV-0127/ })
        .getByRole("rowheader")
        .innerText(),
      "INV-0127",
    );
    same(
      "最初の並び",
      [await ids(), await sorted()],
      [["INV-0126", "INV-0127", "INV-0125", "INV-0128"], ["支払期限 ascending"]],
    );
    const amount = table.getByRole("button", { name: "金額" });
    await amount.focus();
    await page.keyboard.press("Enter");
    same(
      "Enter で昇順",
      [await ids(), await sorted()],
      [["INV-0125", "INV-0127", "INV-0126", "INV-0128"], ["金額 ascending"]],
    );
    await page.keyboard.press("Space");
    same(
      "もう一度押すと降順",
      [await ids(), await sorted()],
      [["INV-0128", "INV-0126", "INV-0127", "INV-0125"], ["金額 descending"]],
    );
    same("並べ替えたあともフォーカスが残る", await focused(page), "金額");
  });

  await group("Table の選択", async (page) => {
    const table = page.getByRole("table", { name: "並べ替えと選択" });
    const all = table.getByRole("checkbox", { name: "すべて選択" });
    const selected = () => table.locator("tr[data-selected]").count();
    same("一部だけ選択", [await selected(), await all.evaluate((e) => e.indeterminate)], [1, true]);
    await all.click();
    same("すべて選択", [await selected(), await all.isChecked()], [4, true]);
    await table.getByRole("checkbox", { name: "INV-0126 を選択" }).press("Space");
    same("1 行だけ解除", [await selected(), await all.evaluate((e) => e.indeterminate)], [3, true]);
    const offsets = await table.locator("tbody tr").evaluateAll((rows) =>
      rows.map((row) => {
        const middle = (e) =>
          (e.getBoundingClientRect().top + e.getBoundingClientRect().bottom) / 2;
        return Math.abs(middle(row.querySelector("input")) - middle(row)) <= 1;
      }),
    );
    same("Checkbox が行の中央にある", offsets, [true, true, true, true]);
  });

  await group(
    "Table のスクロール（390px）",
    async (page) => {
      const table = page.getByRole("table", { name: "請求書", exact: true });
      const root = table.locator("..");
      const scrollable = [0, "group", "請求書"];
      same(
        "はみ出すとフォーカスできる",
        await until(
          () =>
            root.evaluate((e) => [
              e.tabIndex,
              e.getAttribute("role"),
              e.getAttribute("aria-label"),
            ]),
          scrollable,
        ),
        scrollable,
      );
      await root.focus();
      same(
        "→ で横にスクロール",
        await holdUntil(page, "ArrowRight", () => root.evaluate((e) => e.scrollLeft > 0)),
        true,
      );
      same(
        "ページは横にはみ出さない",
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      );
      const empty = page
        .getByRole("table", { name: "該当なし" })
        .getByText("該当する請求書はありません");
      same(
        "該当なしの文が、見えている範囲の中央にある",
        await empty.evaluate((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          const { left, right } = range.getBoundingClientRect();
          return Math.abs((left + right) / 2 - innerWidth / 2) < 2;
        }),
        true,
      );
    },
    { viewport: { width: 390, height: 844 } },
  );

  await group("Table の見出しの固定", async (page) => {
    const root = page.getByRole("table", { name: "見出しの固定", exact: true }).locator("..");
    const wide = page.getByRole("table", { name: "請求書", exact: true }).locator("..");
    same("はみ出していなければフォーカスできない", await wide.evaluate((e) => e.tabIndex), -1);
    // はみ出しているかは、次のフレームで調べる。その前は、フォーカスを移せない
    await until(() => root.evaluate((e) => e.tabIndex), 0);
    await root.focus();
    const isEnd = () =>
      root.evaluate((e) => e.scrollTop > 0 && e.scrollHeight - e.clientHeight - e.scrollTop < 2);
    same("End で最後までスクロールする", await holdUntil(page, "End", isEnd), true);
    const result = await root.evaluate((e) => {
      const head = e.querySelector("th");
      const { left, top } = head.getBoundingClientRect();
      const front = document.elementFromPoint(left + 20, top + 20);
      return [
        e.scrollTop > 0,
        Math.round(top - e.getBoundingClientRect().top) <= 1,
        head.contains(front),
      ];
    });
    same("スクロールしても見出しが上に残り、行より手前に表示する", result, [true, true, true]);
  });

  /* ---- Pagination ---- */
  await group("Pagination の操作", async (page) => {
    const nav = page.getByRole("navigation", { name: "請求書のページ送り" });
    const current = () => nav.locator('[aria-current="page"]').allInnerTexts();
    const labels = () => nav.locator('[data-part="item"], [data-part="ellipsis"]').allInnerTexts();
    same(
      "現在のページ",
      [await current(), await labels()],
      [["5"], ["1", "…", "4", "5", "6", "…", "10"]],
    );
    const width = (await nav.locator('[data-part="last-trigger"]').boundingBox()).x;
    await nav.getByRole("button", { name: "6 ページ目" }).click();
    same(
      "番号で移動",
      [await current(), await focused(page)],
      [["6"], engine === "webkit" ? "body" : "6 ページ目"],
    );
    const next = nav.getByRole("button", { name: "次のページ" });
    await next.focus();
    for (let count = 0; count < 4; count++) await page.keyboard.press("Enter");
    same(
      "最後のページ",
      [await current(), await labels()],
      [["10"], ["1", "…", "6", "7", "8", "9", "10"]],
    );
    same(
      "端では aria-disabled になり、フォーカスが残る",
      [await next.getAttribute("aria-disabled"), await focused(page)],
      ["true", "次のページ"],
    );
    await page.keyboard.press("Enter");
    same("端で押しても移動しない", await current(), ["10"]);
    same(
      "ボタンの位置が変わらない",
      Math.abs((await nav.locator('[data-part="last-trigger"]').boundingBox()).x - width) < 1,
      true,
    );
    await nav.getByRole("button", { name: "最初のページ" }).press("Enter");
    same(
      "最初のページ",
      [
        await current(),
        await nav.getByRole("button", { name: "前のページ" }).getAttribute("aria-disabled"),
      ],
      [["1"], "true"],
    );
    same("範囲の表示", await nav.getByText("件 /").innerText(), "1〜20 件 / 196 件");
  });

  await group("Pagination のリンク", async (page) => {
    const nav = page.getByRole("navigation", { name: "リンクのページ送り" });
    same(
      "リンク先",
      await nav.getByRole("link", { name: "2 ページ目" }).getAttribute("href"),
      "#page-2",
    );
    const next = nav.getByRole("link", { name: "次のページ" });
    same(
      "端のリンクは href を付けない",
      [await next.getAttribute("href"), await next.getAttribute("aria-disabled")],
      [null, "true"],
    );
  });

  /* ---- Tag ---- */
  await group("Tag を外したあとのフォーカス", async (page) => {
    const tags = page.getByRole("group", { name: "絞り込みの条件" });
    const remove = (name) => tags.getByRole("button", { name });
    await remove("ステータス「承認待ち」を外す").focus();
    await page.keyboard.press("Enter");
    await settle(page);
    same("次の Tag に移る", await focused(page), "取引先「株式会社サンプル商事」を外す");
    await page.keyboard.press("Enter");
    await settle(page);
    same("次がなければ前の Tag に移る", await focused(page), "ステータス「下書き」を外す");
    await page.keyboard.press("Space");
    await settle(page);
    same("1 つもなければ、指定した要素に移る", await focused(page), "条件を元に戻す");
  });

  /* ---- Combobox の Tag ---- */
  await group("Combobox の Tag", async (page) => {
    const root = page
      .locator('[data-scope="combobox"][data-part="root"]')
      .filter({ has: page.getByText("共有先（複数）", { exact: true }) });
    const input = root.getByRole("combobox");
    const names = () => root.locator('[data-scope="tag"][data-part="root"]').allInnerTexts();
    const list = root.locator('[data-part="content"]:not([hidden])');
    same("選択中はプレースホルダーを表示しない", await input.getAttribute("placeholder"), null);
    same("選択した項目が並ぶ", await names(), ["営業部", "経理部", "情報システム部"]);
    await root.getByRole("button", { name: "「経理部」を外す" }).focus();
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "外すと入力欄に移り、一覧は開かない",
      [
        await names(),
        await input.evaluate((e) => e === document.activeElement),
        await list.count(),
      ],
      [["営業部", "情報システム部"], true, 0],
    );
    await page.keyboard.type("けいり");
    await settle(page);
    same("絞り込んでも Tag は残る", await names(), ["営業部", "情報システム部"]);
    await page.keyboard.press("Enter");
    await settle(page);
    same("選択すると Tag が増える", await names(), ["営業部", "情報システム部", "経理部"]);
    await root.getByRole("button", { name: "「営業部」を外す" }).click();
    await settle(page);
    same("一覧を開いたまま外す", await names(), ["情報システム部", "経理部"]);
    await page.keyboard.press("Escape");
    await root.getByRole("button", { name: "選択を解除" }).click();
    await settle(page);
    same(
      "すべて解除",
      [await names(), await input.getAttribute("placeholder")],
      [[], "部署を検索"],
    );

    const height = (label) =>
      page
        .locator('[data-scope="combobox"][data-part="root"]')
        .filter({ has: page.getByText(label, { exact: true }) })
        .locator('[data-part="control"]')
        .evaluate((e) => e.offsetHeight);
    same(
      "1 行のときの高さは、Tag のない欄と同じ",
      [await height("共有先（1 件）"), await height("共有先 sm")],
      [await height("所属"), await height("検索 sm")],
    );
    for (const label of ["共有先 disabled", "共有先 readOnly"])
      same(
        `${label} では外せない`,
        await page
          .locator('[data-scope="combobox"][data-part="root"]')
          .filter({ has: page.getByText(label, { exact: true }) })
          .locator('[data-scope="tag"] button')
          .count(),
        0,
      );
  });

  if (engine !== "webkit")
    await group("Tab の順番", async (page) => {
      await page
        .getByRole("table", { name: "並べ替えと選択" })
        .getByRole("checkbox", { name: "すべて選択" })
        .focus();
      const order = [];
      for (let count = 0; count < 4; count++) {
        await page.keyboard.press(tab);
        order.push(await focused(page));
      }
      same("見出しから行へ移る", order, ["請求書番号", "支払期限", "金額", "INV-0126 を選択"]);
    });
});
