// 状態を signal でそのまま渡したときの操作。Hono で、部品を描き直さないことも確かめる
import { button, isFocused } from "../helpers.mjs";

export default async function ({ group, equal, soon, renders }) {
  await group("Button の loading と disabled", "Buttons", async (page) => {
    const targets = [
      button(page, "保存"),
      button(page, "削除"),
      page.locator('[data-scope="button"]', { hasText: "次へ" }),
    ];
    const state = () =>
      Promise.all(
        targets.map((target) =>
          target.evaluate((e) => [
            e.hasAttribute("data-loading"),
            e.getAttribute("aria-busy"),
            e.getAttribute("aria-disabled"),
            e.disabled ?? null,
          ]),
        ),
      );
    const press = async () => {
      const results = [];
      for (const target of targets) {
        await button(page, "消す").click();
        await target.evaluate((e) => e.click());
        results.push(await page.locator("output").innerText());
      }
      return results;
    };
    const ready = [
      [false, null, null, false],
      [false, null, null, false],
      [false, null, null, null],
    ];
    await renders("Button", page, async () => {
      await soon("最初の状態", state, ready);
      await soon("押せる", press, ["保存", "削除", "外側"]);
      await button(page, "処理中にする").click();
      await soon("処理中にする", state, [
        [true, "true", "true", false],
        [true, "true", "true", false],
        [true, "true", "true", null],
      ]);
      await soon("処理中は押せない", press, ["", "", ""]);
      await targets[0].focus();
      equal("処理中もフォーカスできる", await isFocused(targets[0]), true);
      await button(page, "処理中をやめる").click();
      await soon("処理中をやめる", state, ready);
      await button(page, "無効にする").click();
      await soon(
        "無効にする",
        async () => (await state()).map(([, , disabled, native]) => [disabled, native]),
        [
          [null, true],
          [null, true],
          ["true", null],
        ],
      );
      await soon("無効なら押せない", press, ["", "", ""]);
      await button(page, "無効をやめる").click();
      await soon("また押せる", press, ["保存", "削除", "外側"]);
    });
  });

  await group("Pagination の page と count", "Pages", async (page) => {
    const nav = (name) => page.getByRole("navigation", { name });
    const numbers = (name) =>
      nav(name)
        .locator('[data-part="item"], [data-part="ellipsis"]')
        .evaluateAll((all) =>
          all
            .map((e) => (e.getAttribute("aria-current") ? `[${e.textContent}]` : e.textContent))
            .join(" "),
        );
    const ends = (name) =>
      nav(name)
        .locator('[data-part$="trigger"]')
        .evaluateAll((all) =>
          all.map((e) => [
            e.getAttribute("aria-disabled"),
            e.getAttribute("href"),
            e.getAttribute("tabindex"),
          ]),
        );
    const range = () => nav("範囲").innerText();
    await soon(
      "最初の状態",
      async () => [await numbers("ボタン"), await numbers("リンク"), await range()],
      ["[1] 2 3 4 5", "[1] 2 3 4 5", "50 件中 1〜10 件"],
    );
    equal("前へは、移動先がない", await ends("リンク"), [
      ["true", null, "0"],
      [null, "#page-2", null],
    ]);
    await renders(
      "Pagination",
      page,
      async () => {
        await nav("ボタン").getByRole("button", { name: "次のページ" }).click();
        await soon(
          "次へ進む",
          async () => [
            await numbers("ボタン"),
            await numbers("リンク"),
            await range(),
            await ends("リンク"),
          ],
          [
            "1 [2] 3 4 5",
            "1 [2] 3 4 5",
            "50 件中 11〜20 件",
            [
              [null, "#page-1", null],
              [null, "#page-3", null],
            ],
          ],
        );
        await button(page, "4 ページ目に移動").click();
        await soon("外から変える", async () => [await numbers("ボタン"), await range()], [
          "1 2 3 [4] 5",
          "50 件中 31〜40 件",
        ]);
        await nav("断る").getByRole("button", { name: "次のページ" }).click();
        await soon("変更を断る", () => numbers("断る"), "1 [2] 3 4 5");
      },
      ["Context"],
    );
    await button(page, "20 件にする").click();
    await soon(
      "件数が減ると、最後のページになる",
      async () => [await numbers("ボタン"), await range()],
      ["1 [2]", "20 件中 11〜20 件"],
    );
  });

  await group("表示の部品", "Shows", async (page) => {
    const bar = page.getByRole("progressbar");
    const progress = async () => [
      await bar.getAttribute("aria-valuenow"),
      await bar.getAttribute("aria-valuetext"),
      await page.locator('[data-scope="progress"][data-part="root"]').getAttribute("data-state"),
      await page
        .locator('[data-scope="progress"][data-part="range"]')
        .evaluate((e) => e.style.width),
      await page.locator('[data-scope="progress"][data-part="value-text"]').innerText(),
    ];
    const avatar = () =>
      page
        .locator('[data-scope="avatar"][data-part="root"]')
        .evaluate((e) => [
          e.innerText,
          [...e.querySelectorAll("img")].map(
            (image) => decodeURIComponent(image.src).match(/fill="(\w+)"/)?.[1] ?? "不明",
          ),
        ]);
    await soon("Avatar: 読み込むと、文字を消す", avatar, ["", ["red"]]);
    await renders("表示の部品", page, async () => {
      await soon("Progress: 最初の値", progress, ["30", "30%", "loading", "30%", "30%"]);
      await button(page, "100 にする").click();
      await soon("Progress: 値を変える", progress, ["100", "100%", "complete", "100%", "100%"]);
      await button(page, "終わりをなくす").click();
      await soon("Progress: null にする", progress, [null, null, "indeterminate", "", ""]);
      await button(page, "画像を変える").click();
      await soon("Avatar: 画像を変える", avatar, ["", ["blue"]]);
      await button(page, "読めない画像にする").click();
      await soon("Avatar: 読み込めないと、文字に戻る", avatar, ["山", []]);
      await button(page, "画像をなくす").click();
      await soon("Avatar: 画像をなくす", avatar, ["山", []]);
      const link = page.getByRole("link", { name: "請求書" });
      const menu = () =>
        link.evaluate((e) =>
          ["aria-current", "aria-description", "data-unread"].map((name) => e.getAttribute(name)),
        );
      await soon("Sidebar: 最初の状態", menu, [null, "未読あり", ""]);
      await button(page, "現在のページにする").click();
      await soon("Sidebar: 現在のページにする", menu, ["page", null, null]);
      const item = page.locator('[data-scope="timeline"][data-part="item"]');
      const rest = async () => [
        await item.getAttribute("data-state"),
        await item.getAttribute("aria-current"),
        await page.locator('[data-scope="badge"]').getAttribute("data-tone"),
        await page.locator('[data-scope="alert"][data-part="root"]').getAttribute("data-tone"),
      ];
      await soon("Timeline・Badge・Alert: 最初の状態", rest, [
        "current",
        "step",
        "warning",
        "warning",
      ]);
      await button(page, "完了にする").click();
      await soon("Timeline・Badge・Alert: 完了にする", rest, ["done", null, "success", "success"]);
    });
  });

  await group("Steps の step", "Flow", async (page) => {
    const state = () =>
      page
        .getByRole("listitem")
        .evaluateAll((all) =>
          all.map((e) => [
            e.hasAttribute("data-complete"),
            !!e.querySelector("[aria-current]"),
            e.textContent.endsWith("完了") && e.hasAttribute("data-complete"),
          ]),
        );
    const content = (name) => page.getByRole("group", { name });
    const [done, now, later] = [
      [true, false, true],
      [false, true, false],
      [false, false, false],
    ];
    // 「完了」の文字は、完了したときに足す
    await renders(
      "Steps",
      page,
      async () => {
        await soon("最初の状態", state, [now, later, later, now, later]);
        await button(page, "次へ").focus();
        await page.keyboard.press("Enter");
        await soon(
          "次へ進むと、新しい中身にフォーカスを移す",
          async () => [await state(), await isFocused(content("確認"))],
          [[done, now, later, done, now], true],
        );
        await page.getByRole("button", { name: "段階 1" }).click();
        await soon(
          "段階を押して戻る",
          async () => [await state(), await content("選択").isVisible()],
          [[now, later, later, now, later], true],
        );
      },
      ["VisuallyHidden"],
    );
  });

  await group("FileUpload の acceptedFiles", "Files", async (page) => {
    const input = page.locator('input[type="file"]');
    const state = async () => [
      await page.locator('[data-part="item-name"]').allInnerTexts(),
      await input.evaluate((e) => [...e.files].map((file) => file.name)),
    ];
    const file = (name) => ({ name, mimeType: "text/plain", buffer: Buffer.from("1") });
    // 一覧の項目は、増えた分を描く
    await renders(
      "FileUpload",
      page,
      async () => {
        await input.setInputFiles([file("a.txt"), file("b.txt")]);
        await soon("選択する", state, [
          ["a.txt", "b.txt"],
          ["a.txt", "b.txt"],
        ]);
        await button(page, "a.txt を削除").click();
        await soon(
          "削除する",
          async () => [...(await state()), await isFocused(button(page, "b.txt を削除"))],
          [["b.txt"], ["b.txt"], true],
        );
        await button(page, "無効にする").click();
        await soon(
          "無効にする",
          async () => [
            await input.isDisabled(),
            await button(page, "b.txt を削除").isDisabled(),
            await page
              .locator('[data-part="dropzone"]')
              .evaluate((e) => e.hasAttribute("data-disabled")),
          ],
          [true, true, true],
        );
        await button(page, "空にする").click();
        await soon("外から空にする", state, [[], []]);
      },
      ["Item", "IconButton", "Button", "Icon", "Slot"],
    );
  });
}
