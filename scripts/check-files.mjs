// FileUpload の操作を、確認画面で確かめる。
//   pnpm check:files            3 つのブラウザを同時に動かす
//   pnpm check:files chromium   1 つだけ動かす
import { check, settle } from "./lib/check.mjs";

const file = (name, size = 10, mimeType = "application/pdf") => ({
  name,
  mimeType,
  buffer: Buffer.alloc(size, 1),
});
const png = {
  name: "領収書.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};
const MB = 1024 * 1024;

await check("#file-upload", async ({ engine, group, same }) => {
  const form = (page) => page.getByTestId("file-form");
  const input = (page) => form(page).locator('input[type="file"]');
  const names = (scope, type = "accepted") =>
    scope.locator(`[data-type="${type}"] [data-part="item-name"]`).allInnerTexts();
  const reasons = (scope) =>
    scope.locator('[data-type="rejected"] [data-part="item-size-text"]').allInnerTexts();
  const held = (locator) => locator.evaluate((e) => [...e.files].map((f) => f.name));
  const isFocused = (locator) => locator.evaluate((e) => e === document.activeElement);
  /** ドロップする場所、ファイル、送信のボタンが、上から順に重ならずに並ぶか */
  const stacked = (scope) =>
    scope
      .locator(
        '[data-part="dropzone"], [data-scope="file-upload"][data-part="item-group"], [type="submit"]',
      )
      .evaluateAll((all) => {
        const boxes = all.map((e) => e.getBoundingClientRect());
        return boxes.slice(1).map((box, index) => box.top >= boxes[index].bottom);
      });
  /** ファイルを選択する画面を、ボタンから開いて選択する */
  const pick = async (page, opener, files) => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), opener.click()]);
    await chooser.setFiles(files);
    await settle(page);
    return chooser;
  };
  const drag = (locator, type, files, init = {}) =>
    locator.evaluate(
      (e, { type, files, init }) => {
        const dataTransfer = new DataTransfer();
        for (const [name, mime] of files)
          dataTransfer.items.add(new File(["1"], name, { type: mime, lastModified: 1 }));
        if (!files.length) dataTransfer.setData("text/plain", "文字");
        return !e.dispatchEvent(
          new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer, ...init }),
        );
      },
      { type, files, init },
    );

  await group("選択と送信", async (page) => {
    const button = form(page).getByText("ファイルを選択", { exact: true });
    const send = form(page).getByRole("button", { name: "領収書を送信" });
    same(
      "名前と、複数の選択",
      await input(page).evaluate((e) => [
        [...e.labels].map((l) => l.innerText.replace(/\s+/g, " ")),
        e.required,
        e.multiple,
        e.accept,
      ]),
      [["領収書必須", "ファイルを選択"], true, true, "image/*,.pdf"],
    );

    await send.click();
    await settle(page);
    same(
      "エラーの欄にフォーカスを移す",
      [await isFocused(input(page)), await input(page).getAttribute("aria-invalid")],
      [true, "true"],
    );
    same(
      "フォーカスの輪は、ボタンに表示する",
      await button.evaluate((e) => getComputedStyle(e).outlineStyle),
      "solid",
    );
    same(
      "補足文とエラーの文",
      await input(page).evaluate((e) =>
        e
          .getAttribute("aria-describedby")
          .split(" ")
          .map((id) => document.getElementById(id).innerText),
      ),
      ["領収書を選択してください。", "画像か PDF を 3 件まで。1 件 2 MB まで。"],
    );

    // Mac の Finder で付けた名前は、濁点が分かれていることがある
    const split = "請求書（がぎぐ）.pdf".normalize("NFD");
    await pick(page, button, [png, file(split, 1536)]);
    same("一覧", await names(form(page)), ["領収書.png", "請求書（がぎぐ）.pdf"]);
    same(
      "一覧は、ドロップする場所の下に並び、後ろのボタンに重ならない",
      await stacked(form(page)),
      [true, true],
    );
    same("大きさ", await form(page).locator('[data-part="item-size-text"]').allInnerTexts(), [
      `${png.buffer.length} B`,
      "1.5 KB",
    ]);
    same(
      "画像だけ、縮小した画像を表示する",
      await form(page)
        .locator("img")
        .evaluateAll(async (all) => {
          await Promise.all(all.map((e) => e.decode()));
          return all.map((e) => e.naturalWidth);
        }),
      [1],
    );

    await pick(page, form(page).locator('[data-scope="field"][data-part="label"]'), [
      file("追加.PDF"),
    ]);
    same("ラベルを押しても選択でき、前の分に足す", await names(form(page)), [
      "領収書.png",
      "請求書（がぎぐ）.pdf",
      "追加.PDF",
    ]);
    await send.click();
    await settle(page);
    same(
      "送信する内容",
      await page.getByTestId("file-sent").innerText(),
      `領収書.png(${png.buffer.length}) / ${split}(1536) / 追加.PDF(10)`,
    );
  });

  await group("受け付けないファイル", async (page) => {
    const upload = (files) =>
      input(page)
        .setInputFiles(files)
        .then(() => settle(page));
    await upload([file("a.pdf"), file("b.txt", 10, "text/plain"), file("c.pdf", 2 * MB + 1)]);
    same(
      "受け付けた分だけを残す",
      [await names(form(page)), await held(input(page))],
      [["a.pdf"], ["a.pdf"]],
    );
    same(
      "理由",
      [await names(form(page), "rejected"), await reasons(form(page))],
      [
        ["b.txt", "c.pdf"],
        ["この形式のファイルは選択できません。", "上限の 2 MB を超えています。"],
      ],
    );
    same("理由は、受け付けたファイルの下に並ぶ", await stacked(form(page)), [true, true, true]);
    same(
      "理由を読み上げる",
      await form(page).locator('[aria-live="polite"] [data-type="rejected"]').count(),
      2,
    );
    await form(page).getByRole("button", { name: "b.txt を削除" }).click();
    await settle(page);
    same("理由を消す", await names(form(page), "rejected"), ["c.pdf"]);
    await upload([file("d.pdf"), file("e.pdf"), file("f.pdf")]);
    same(
      "上限の件数まで受け付ける",
      [await names(form(page)), await names(form(page), "rejected"), await reasons(form(page))],
      [["a.pdf", "d.pdf", "e.pdf"], ["f.pdf"], ["選択できるファイルは 3 件までです。"]],
    );
  });

  await group("選び直しとキャンセル", async (page) => {
    await input(page).setInputFiles([file("a.pdf")]);
    await settle(page);
    const opened = await input(page).evaluate((e) => {
      // 画面は開かずに、開いた直後と、閉じたあとの中身を見る
      e.addEventListener("click", (event) => event.preventDefault(), { once: true });
      e.click();
      const empty = e.value === "";
      e.dispatchEvent(new Event("cancel", { bubbles: true }));
      return [empty, [...e.files].map((f) => f.name)];
    });
    same("開くときに空にし、キャンセルすると戻す", opened, [true, ["a.pdf"]]);
    await pick(page, form(page).getByText("ファイルを選択", { exact: true }), [file("a.pdf", 20)]);
    same(
      "同じ名前で、中身が変わったファイル",
      await form(page).locator('[data-part="item-size-text"]').allInnerTexts(),
      ["10 B", "20 B"],
    );
  });

  await group("削除とリセット", async (page) => {
    await input(page).setInputFiles([file("a.pdf"), file("b.pdf"), file("c.pdf")]);
    await settle(page);
    const remove = (name) => form(page).getByRole("button", { name: `${name} を削除` });
    await remove("b.pdf").focus();
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "次のファイルの削除ボタンに移る",
      [await names(form(page)), await isFocused(remove("c.pdf"))],
      [["a.pdf", "c.pdf"], true],
    );
    await page.keyboard.press("Enter");
    await settle(page);
    same("次がなければ前に移る", await isFocused(remove("a.pdf")), true);
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "1 件もなければ、選択のボタンに移る",
      [await isFocused(input(page)), await held(input(page))],
      [true, []],
    );

    await input(page).setInputFiles([file("a.pdf"), file("b.txt", 10, "text/plain")]);
    await settle(page);
    await form(page).getByRole("button", { name: "領収書をリセット" }).click();
    await settle(page);
    same(
      "リセットすると、すべて消える",
      [await names(form(page)), await names(form(page), "rejected"), await held(input(page))],
      [[], [], []],
    );
  });

  await group("form action", async (page) => {
    const action = page.getByTestId("file-action");
    const field = action.locator('input[type="file"]');
    const send = action.getByRole("button", { name: "明細を送信" });
    await send.click();
    await settle(page);
    same(
      "必須の欄が空なら送信しない",
      [
        await page.getByTestId("file-action-result").innerText(),
        await field.evaluate((e) => e.validity.valueMissing),
      ],
      ["", true],
    );
    // Windows では、CSV の形式が Excel のものになることがある。拡張子で判定する
    await field.setInputFiles([file("明細.csv", 5, "application/vnd.ms-excel")]);
    await settle(page);
    for (const count of [1, 2]) {
      await send.click();
      await page.getByText(`${count} 回目: 明細.csv(5)`, { exact: true }).waitFor();
      await settle(page);
      same(
        `${count} 回目の送信のあとも、ファイルが残る`,
        [await names(action), await held(field)],
        [["明細.csv"], ["明細.csv"]],
      );
    }
    await field.setInputFiles([file("翌月.csv", 7, "text/csv")]);
    await settle(page);
    same(
      "1 件だけのときは入れ替わる",
      [await names(action), await held(field)],
      [["翌月.csv"], ["翌月.csv"]],
    );
  });

  await group("ドラッグ", async (page) => {
    const zone = form(page).locator('[data-part="dropzone"]');
    const dragging = () => zone.evaluate((e) => e.hasAttribute("data-dragging"));
    const pdf = [["ドロップ.pdf", "application/pdf"]];
    same("ファイルを受け取る", [await drag(zone, "dragover", pdf), await dragging()], [true, true]);
    const box = await zone.boundingBox();
    const inside = { clientX: box.x + 20, clientY: box.y + 20 };
    await drag(zone, "dragleave", pdf, inside);
    same("中の要素に移っても、受け取れる表示のままにする", await dragging(), true);
    await drag(zone, "dragleave", pdf, { clientX: 0, clientY: 0 });
    await settle(page);
    same("外に出ると、表示を戻す", await dragging(), false);
    await drag(zone, "dragover", pdf);
    await drag(zone, "drop", [...pdf, ["メモ.txt", "text/plain"]]);
    await settle(page);
    same(
      "ドロップしたファイル",
      [
        await dragging(),
        await names(form(page)),
        await names(form(page), "rejected"),
        await held(input(page)),
      ],
      [false, ["ドロップ.pdf"], ["メモ.txt"], ["ドロップ.pdf"]],
    );
    await drag(zone, "drop", pdf);
    await settle(page);
    same(
      "同じファイル",
      [await names(form(page)), await reasons(form(page))],
      [["ドロップ.pdf"], ["同じファイルを選択済みです。"]],
    );
    same(
      "文字のドラッグは受け取らない",
      [await drag(zone, "dragover", []), await dragging()],
      [false, false],
    );
    same(
      "外にドロップしても、ファイルを開かない",
      await drag(page.locator("h2").first(), "drop", pdf),
      true,
    );
    const disabled = page.locator('#file-upload [data-part="dropzone"][data-disabled]');
    await drag(disabled, "dragover", pdf);
    same(
      "無効な欄には、ドロップできない",
      [
        await drag(disabled, "drop", pdf),
        await disabled.evaluate((e) => [
          e.hasAttribute("data-dragging"),
          e.parentElement.querySelectorAll("li").length,
        ]),
      ],
      [true, [false, 0]],
    );
  });

  if (engine !== "firefox")
    await group(
      "タッチ端末",
      async (page) => {
        same(
          "ドロップの案内を表示しない",
          await form(page).locator('[data-part="dropzone-text"]').isVisible(),
          false,
        );
        const sizes = await page
          .locator('#file-upload [data-scope="button"]')
          .evaluateAll((all) => all.map((e) => e.offsetHeight >= 24));
        same("押せる範囲は 24px 以上", sizes.every(Boolean), true);
      },
      { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    );
});
