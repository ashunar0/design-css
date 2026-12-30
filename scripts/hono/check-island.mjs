// サーバーで描いてから、ブラウザで描き直すアイランド。状態は signal で持つ
import { settle } from "../lib/check.mjs";
import { difference } from "./html.mjs";
import { button, focused, isFocused } from "./helpers.mjs";

/** @param html サーバーで描いた HTML */
export default async function (html, { engine, group: run, same, soon: eventually }) {
  const island = (title, test) =>
    run(
      `アイランド ${title}`,
      async (page) => {
        await page.locator("#root").evaluate((e, html) => (e.innerHTML = html), html);
        await test(page);
      },
      { path: "scripts/hono/island.html", query: "", ready: "h1" },
    );
  const start = (page) => page.evaluate(() => window.start());
  /**
   * 比べるための HTML。次の 2 つは、そろえてから比べる
   * - style: サーバーは書いたまま、ブラウザは 0 を 0px にするなど、書き方を変えて出力する
   * - ない要素を指す aria-labelledby: Zag.js が、ブラウザで動き始めたあとに外す。React 版も同じ
   */
  const htmlOf = (page) =>
    page.locator("#root").evaluate((root) => {
      const copy = root.cloneNode(true);
      // oxlint-disable-next-line no-self-assign -- style の書き方を、ブラウザの形にそろえる
      for (const e of copy.querySelectorAll("[style]")) e.style.cssText = e.style.cssText;
      for (const e of copy.querySelectorAll("[aria-labelledby]"))
        if (
          !e
            .getAttribute("aria-labelledby")
            .split(" ")
            .some((id) => document.getElementById(id))
        )
          e.removeAttribute("aria-labelledby");
      return copy.innerHTML;
    });
  const edit = (page) => page.getByRole("dialog", { name: "題名の編集" });

  await island("signal で動かす", async (page) => {
    const before = await htmlOf(page);
    await start(page);
    await settle(page);
    same("描き直した DOM が、サーバーの HTML と同じ", difference(before, await htmlOf(page)), []);
    await button(page, "編集").click();
    const input = edit(page).getByLabel("題名");
    await eventually(
      "signal でモーダルを開く",
      () => edit(page).evaluate((e) => e.matches(":modal")),
      true,
    );
    await input.fill("");
    await button(page, "保存").click();
    const error = edit(page).getByText("題名を入力してください");
    await eventually(
      "エラーを表示する",
      async () => [await error.count(), await input.getAttribute("aria-invalid")],
      [1, "true"],
    );
    await input.click();
    await page.keyboard.type("議事", { delay: 20 });
    await eventually(
      "続けて入力できる",
      async () => [await input.inputValue(), await isFocused(input)],
      ["議事", true],
    );
    const save = edit(page).getByRole("button", { name: "保存" });
    await save.click();
    await eventually(
      "送信中の表示になり、フォーカスが残る",
      async () => [await save.getAttribute("aria-busy"), await isFocused(save)],
      ["true", engine !== "webkit"],
    );
    await eventually(
      "保存すると閉じる",
      async () => [await edit(page).count(), await page.getByTestId("saved").innerText()],
      [0, "議事"],
    );
    await eventually("開いたボタンにフォーカスが戻る", () => isFocused(button(page, "編集")), true);
  });

  await island("signal で Tabs・Tag・Pagination・Progress を動かす", async (page) => {
    await start(page);
    await button(page, "下書きを外す").press("Enter");
    await eventually("Tag を外すと、次の Tag に移る", () => focused(page), "承認待ちを外す");
    const next = button(page, "次のページ");
    await next.focus();
    for (const expected of ["2", "3"]) {
      await page.keyboard.press("Enter");
      await eventually(
        `${expected} ページ目に進み、フォーカスが残る`,
        async () => [
          await page.locator('[aria-current="page"]').innerText(),
          await isFocused(next),
        ],
        [expected, true],
      );
    }
    await page.getByRole("tab", { name: "一覧" }).focus();
    await page.keyboard.press("ArrowRight");
    await eventually(
      "矢印キーでタブが変わる",
      async () => [await focused(page), await page.getByRole("tabpanel", { name: "一覧" }).count()],
      ["進み具合", 0],
    );
    await eventually(
      "Progress に signal の値が出る",
      () => page.getByRole("progressbar", { name: "確認済み" }).getAttribute("aria-valuetext"),
      "60%",
    );
  });

  await island("signal で Select を動かす", async (page) => {
    await start(page);
    const city = page.getByRole("combobox", { name: "拠点" });
    const state = async () => [
      await city.innerText(),
      await page.getByTestId("city").innerText(),
      await city.getAttribute("aria-expanded"),
      await isFocused(city),
    ];
    await city.click();
    await page.getByRole("option", { name: "大阪" }).click();
    await eventually("選択すると、signal の値が変わり、フォーカスが戻る", state, [
      "大阪",
      "大阪",
      "false",
      true,
    ]);
    await page.keyboard.press("Enter");
    const highlighted = page.locator('[role="option"][data-highlighted]').filter({ visible: true });
    await eventually("開き直すと、選択中の項目を強調する", () => highlighted.allInnerTexts(), [
      "大阪",
    ]);
    await page.keyboard.press("End");
    await eventually("選択で増えた選択肢に移れる", () => highlighted.allInnerTexts(), ["神戸"]);
    await page.keyboard.press("Enter");
    await eventually("増えた選択肢を選択する", state, ["神戸", "神戸", "false", true]);
    await button(page, "選択を解除").click();
    await eventually("解除する", state, ["未選択", "", "false", true]);

    await button(page, "編集").click();
    const role = edit(page).getByRole("combobox", { name: "権限" });
    await role.focus();
    await page.keyboard.press("ArrowDown");
    await eventually("Dialog の中で開く", () => highlighted.allInnerTexts(), ["閲覧"]);
    await page.keyboard.press("ArrowDown");
    await eventually("次の項目に移る", () => highlighted.allInnerTexts(), ["編集"]);
    await page.keyboard.press("Enter");
    await eventually(
      "選択しても、Dialog は開いたまま",
      async () => [await role.innerText(), await edit(page).count(), await isFocused(role)],
      ["編集", 1, true],
    );
  });

  /** 操作の間に、部品を描いた回数。利用側と部品の両方を数える */
  const rendersOf = (page) => async (operate) => {
    await page.evaluate(() => (window.renders = 0));
    await operate();
    await settle(page);
    return page.evaluate(() => window.renders);
  };

  await island("signal をそのまま渡す", async (page) => {
    await start(page);
    await settle(page);
    const area = page.getByRole("region", { name: "signal をそのまま渡す", exact: true });
    const fruit = area.getByRole("combobox", { name: "果物" });
    const output = area.getByTestId("direct");
    const press = (name) => area.getByRole("button", { name, exact: true }).click();
    const sent = () => area.locator("select").evaluate((e) => e.value);
    const renders = rendersOf(page);
    same(
      "Tabs: 外から変えても、描き直さない",
      await renders(async () => {
        await press("B に変更");
        await eventually(
          "Tabs: 外から変える",
          async () => [
            await area.getByRole("tab", { selected: true }).innerText(),
            await area.getByRole("tabpanel").innerText(),
          ],
          ["B", "B の中身"],
        );
      }),
      0,
    );
    same(
      "Tabs: 操作しても、描き直さない",
      await renders(async () => {
        await area.getByRole("tab", { name: "B" }).press("ArrowLeft");
        await eventually(
          "Tabs: 操作で signal の値が変わる",
          async () => [await output.innerText(), await area.getByRole("tabpanel").innerText()],
          ["a りんご", "A の中身"],
        );
      }),
      0,
    );
    same(
      "Select: 外から変えても、描き直さない",
      await renders(async () => {
        await press("みかんに変更");
        await eventually(
          "Select: 外から変える",
          async () => [await fruit.innerText(), await sent()],
          ["みかん", "みかん"],
        );
      }),
      0,
    );
    await press("一覧を開く");
    const highlighted = area.locator('[role="option"][data-highlighted]');
    await eventually(
      "Select: open の signal で開く",
      async () => [await fruit.getAttribute("aria-expanded"), await highlighted.allInnerTexts()],
      ["true", []],
    );
    await eventually(
      "Select: 一覧にフォーカスが移る",
      () => page.evaluate(() => document.activeElement.role),
      "listbox",
    );
    same(
      "Select: 項目を移っても、描き直さない",
      await renders(async () => {
        await page.keyboard.press("ArrowDown");
        await eventually("Select: 項目を移る", () => highlighted.allInnerTexts(), ["りんご"]);
      }),
      0,
    );
    await page.keyboard.press("Enter");
    await eventually(
      "Select: 選択すると、signal の値が変わって閉じる",
      async () => [
        await output.innerText(),
        await sent(),
        await fruit.getAttribute("aria-expanded"),
        await isFocused(fruit),
      ],
      ["a りんご", "りんご", "false", true],
    );
    await press("未選択に変更");
    await eventually(
      "Select: null で未選択に戻る",
      async () => [await fruit.innerText(), await sent()],
      ["未選択", ""],
    );
    await press("果物を追加");
    await eventually(
      "Select: items の signal で選択肢が増える",
      () =>
        area
          .getByRole("option", { includeHidden: true })
          .evaluateAll((all) =>
            all.filter((e) => e.role === "option").map((e) => e.innerText || e.textContent),
          ),
      ["りんご", "みかん", "ぶどう"],
    );
    await press("無効を切り替え");
    await eventually("Select: disabled の signal で無効になる", () => fruit.isDisabled(), true);
    await press("無効を切り替え");
    await eventually("Select: 有効に戻る", () => fruit.isDisabled(), false);
  });

  await island("Menu と Combobox に signal をそのまま渡す", async (page) => {
    await start(page);
    await settle(page);
    const area = page.getByRole("region", { name: "Menu と Combobox に signal をそのまま渡す" });
    const output = () => area.getByTestId("menus").innerText();
    const press = (name) => area.getByRole("button", { name, exact: true }).click();
    const renders = rendersOf(page);
    const checked = () =>
      area
        .locator('[role^="menuitem"][aria-checked="true"]')
        .evaluateAll((all) => all.map((e) => e.textContent));
    const highlighted = area
      .locator('[role^="menuitem"][data-highlighted]')
      .filter({ visible: true });
    same(
      "Menu: 外から変えても、描き直さない",
      await renders(async () => {
        await press("まとめて変更");
        await eventually(
          "Menu: checked・value・disabled を外から変える",
          async () => [
            await checked(),
            await area
              .locator('[role="menuitem"][aria-disabled="true"]')
              .evaluateAll((all) => all.map((e) => e.textContent)),
          ],
          [["枠線", "日付"], ["固定"]],
        );
      }),
      0,
    );
    await press("メニューを開く");
    await eventually(
      "Menu: open の signal で開き、一覧にフォーカスが移る",
      async () => [
        await area.getByRole("button", { name: "表示", exact: true }).getAttribute("aria-expanded"),
        await page.evaluate(() => document.activeElement.role),
      ],
      ["true", "menu"],
    );
    same(
      "Menu: 操作しても、描き直さない",
      await renders(async () => {
        await page.keyboard.press("ArrowDown");
        await eventually("Menu: 項目を移る", () => highlighted.allInnerTexts(), ["枠線"]);
        await page.keyboard.press("Enter");
        await eventually(
          "Menu: 操作で signal の値が変わる",
          async () => [await output(), await checked()],
          ["false date sato", ["日付"]],
        );
      }),
      0,
    );
    await page.keyboard.press("Escape");
    await eventually(
      "Menu: 閉じる",
      () => area.getByRole("button", { name: "表示", exact: true }).getAttribute("aria-expanded"),
      "false",
    );

    const person = area.getByRole("combobox", { name: "氏名" });
    const options = () => area.getByRole("option").filter({ visible: true }).allInnerTexts();
    same("Combobox: 最初の文字", await person.inputValue(), "佐藤");
    same(
      "Combobox: 外から変えても、描き直さない",
      await renders(async () => {
        await press("鈴木に変更");
        await eventually("Combobox: 外から変える", () => person.inputValue(), "鈴木");
      }),
      0,
    );
    await person.click();
    const active = area.locator('[role="option"][data-highlighted]').filter({ visible: true });
    // 強調される前に入力すると、選択中の候補が強調されたままになる
    await eventually(
      "Combobox: 開くと、選択中の候補を強調する",
      async () => [await options(), await active.allInnerTexts()],
      [["佐藤", "鈴木"], ["鈴木"]],
    );
    const drawn = await page.evaluate(() => window.directMenus);
    await person.fill("佐");
    await eventually(
      "Combobox: collection の signal で絞り込む",
      async () => [await options(), await active.allInnerTexts()],
      [["佐藤"], ["佐藤"]],
    );
    await settle(page);
    same(
      "Combobox: 絞り込んでも、使う側の部品は描き直さない",
      await page.evaluate(() => window.directMenus),
      drawn,
    );
    await page.keyboard.press("Enter");
    await eventually(
      "Combobox: 選択すると、signal の値が変わる",
      async () => [
        await output(),
        await person.inputValue(),
        await person.getAttribute("aria-expanded"),
      ],
      ["false date sato", "佐藤", "false"],
    );
  });

  await island("JS が届く前の操作", async (page) => {
    const guide = page.getByRole("dialog", { name: "説明" });
    await button(page, "説明を表示").click();
    const native = await page.evaluate(() => "commandForElement" in HTMLButtonElement.prototype);
    same("JS がなくても、対応しているブラウザでは開く", await guide.count(), native ? 1 : 0);
    await start(page);
    await settle(page);
    same("描き直すと閉じる", await guide.count(), 0);
    await button(page, "説明を表示").click();
    await eventually("描き直したあとも開く", () => guide.count(), 1);
    await page.keyboard.press("Escape");
    await eventually("描き直したあとも閉じる", () => guide.count(), 0);
  });
}
