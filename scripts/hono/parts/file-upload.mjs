// FileUpload の操作。React 版の check:files と同じ項目
import { settle } from "../../lib/check.mjs";
import { button, isFocused, start } from "../helpers.mjs";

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

export default async function ({ group, equal, soon }) {
  const input = (page) => page.locator('input[type="file"]').first();
  const names = (page, type) =>
    page.locator(`[data-type="${type}"] [data-part="item-name"]`).allInnerTexts();
  const reasons = (page) =>
    page.locator('[data-type="rejected"] [data-part="item-size-text"]').allInnerTexts();
  const held = (page) => input(page).evaluate((e) => [...e.files].map((f) => f.name));
  /** 一覧、受け付けなかった一覧、送信される中身 */
  const state = async (page) => [
    await names(page, "accepted"),
    await names(page, "rejected"),
    await held(page),
  ];
  const text = (page, id) => page.getByTestId(id).innerText();
  const remove = (page, name) => button(page, `${name} を削除`);
  const pick = async (page, opener, files) => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), opener.click()]);
    await chooser.setFiles(files);
    await settle(page);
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

  const select = async (page) => {
    const opener = page.getByText("ファイルを選択", { exact: true });
    await pick(page, opener, [png, file("a.pdf", 1536)]);
    await soon("選択した一覧", () => state(page), [
      ["領収書.png", "a.pdf"],
      [],
      ["領収書.png", "a.pdf"],
    ]);
    equal("使う側に 1 回だけ渡す", await text(page, "files"), "1 領収書.png,a.pdf");
    await soon(
      "画像を表示する",
      () => page.locator("img").evaluateAll((all) => all.map((e) => [e.naturalWidth, e.hidden])),
      [[1, false]],
    );
    await pick(page, page.getByText("領収書", { exact: true }), [file("b.PDF")]);
    await soon("ラベルを押しても選択でき、前の分に足す", () => state(page), [
      ["領収書.png", "a.pdf", "b.PDF"],
      [],
      ["領収書.png", "a.pdf", "b.PDF"],
    ]);
    await button(page, "送信").click();
    await soon(
      "送信する内容",
      () => text(page, "sent"),
      `領収書.png(${png.buffer.length}) / a.pdf(1536) / b.PDF(10)`,
    );
  };
  for (const [title, scene] of [
    ["使う側が持つ値", "Form"],
    ["signal の値", "Signal"],
    ["部品に任せた値", "Own"],
  ])
    await group(`選択と送信: ${title}`, scene, select);
  await group(
    "サーバーで描いたあと",
    "Form",
    async (page) => {
      await start(page);
      await select(page);
    },
    { server: true },
  );

  await group("受け付けないファイル", "Form", async (page) => {
    await input(page).setInputFiles([
      file("a.pdf"),
      file("b.txt", 10, "text/plain"),
      file("c.pdf", 2049),
    ]);
    await soon("受け付けた分だけを残す", () => state(page), [
      ["a.pdf"],
      ["b.txt", "c.pdf"],
      ["a.pdf"],
    ]);
    equal("理由と、使う側が変えた文", await reasons(page), [
      "この形式のファイルは選択できません。",
      "c.pdf は大きすぎます",
    ]);
    equal(
      "読み上げる場所に置く",
      await page.locator('[aria-live="polite"] [data-type="rejected"]').count(),
      2,
    );
    await remove(page, "b.txt").click();
    await soon("理由を消す", () => state(page), [["a.pdf"], ["c.pdf"], ["a.pdf"]]);
    await input(page).setInputFiles([file("d.pdf"), file("e.pdf"), file("f.pdf")]);
    await soon("上限の件数まで受け付ける", () => state(page), [
      ["a.pdf", "d.pdf", "e.pdf"],
      ["f.pdf"],
      ["a.pdf", "d.pdf", "e.pdf"],
    ]);
  });

  await group("同じファイルの選択とキャンセル", "Form", async (page) => {
    await input(page).setInputFiles([file("a.pdf")]);
    await soon("選択する", () => held(page), ["a.pdf"]);
    const opened = await input(page).evaluate((e) => {
      // 選択の画面は開かずに、開いた直後と、閉じたあとの中身を見る
      e.addEventListener("click", (event) => event.preventDefault(), { once: true });
      e.click();
      const count = e.files.length;
      e.dispatchEvent(new Event("cancel", { bubbles: true }));
      return [count, [...e.files].map((f) => f.name)];
    });
    equal("開くときに空にし、キャンセルすると戻す", opened, [0, ["a.pdf"]]);
    await pick(page, page.getByText("ファイルを選択", { exact: true }), [file("a.pdf", 20)]);
    await soon(
      "同じ名前で、中身が変わったファイル",
      () => page.locator('[data-part="item-size-text"]').allInnerTexts(),
      ["10 B", "20 B"],
    );
  });

  for (const [title, scene] of [
    ["使う側が持つ値", "Form"],
    ["部品に任せた値", "Own"],
  ])
    await group(`削除とリセット: ${title}`, scene, async (page) => {
      await input(page).setInputFiles([file("a.pdf"), file("b.pdf"), file("c.pdf")]);
      await soon("3 件", () => held(page), ["a.pdf", "b.pdf", "c.pdf"]);
      await remove(page, "b.pdf").focus();
      await page.keyboard.press("Enter");
      await soon(
        "次のファイルの削除ボタンに移る",
        async () => [...(await state(page)), await isFocused(remove(page, "c.pdf"))],
        [["a.pdf", "c.pdf"], [], ["a.pdf", "c.pdf"], true],
      );
      await page.keyboard.press("Enter");
      await soon(
        "次がなければ前に移る",
        async () =>
          (await names(page, "accepted")).length === 1 && isFocused(remove(page, "a.pdf")),
        true,
      );
      await page.keyboard.press("Enter");
      await soon(
        "1 件もなければ、選択のボタンに移る",
        async () => [...(await state(page)), await isFocused(input(page))],
        [[], [], [], true],
      );
      await input(page).setInputFiles([file("a.pdf"), file("b.txt", 10, "text/plain")]);
      await soon("もう一度選択する", () => state(page), [["a.pdf"], ["b.txt"], ["a.pdf"]]);
      await button(page, "リセット").click();
      await soon("リセットすると、すべて消える", () => state(page), [[], [], []]);
      await input(page).setInputFiles([file("a.pdf")]);
      await soon("リセットのあとも選択できる", () => state(page), [["a.pdf"], [], ["a.pdf"]]);
    });

  await group("変更を断る", "Refuse", async (page) => {
    await input(page).setInputFiles([file("a.pdf")]);
    await settle(page);
    equal("一覧にも、送信される中身にも残らない", await state(page), [[], [], []]);
  });

  await group("form の action", "Action", async (page) => {
    await input(page).setInputFiles([file("明細.csv", 5, "application/vnd.ms-excel")]);
    await soon("選択する", () => state(page), [["明細.csv"], [], ["明細.csv"]]);
    for (const count of [1, 2]) {
      await button(page, "送信").click();
      await soon(`${count} 回目の送信`, () => text(page, "sent"), "明細.csv(5);".repeat(count));
      await soon(`${count} 回目の送信のあとも、ファイルが残る`, () => state(page), [
        ["明細.csv"],
        [],
        ["明細.csv"],
      ]);
    }
    await input(page).setInputFiles([file("翌月.csv", 7, "text/csv")]);
    await soon("1 件だけのときは入れ替わる", () => state(page), [["翌月.csv"], [], ["翌月.csv"]]);
  });

  await group("ドラッグ", "Form", async (page) => {
    const zone = page.locator('[data-part="dropzone"]');
    const dragging = () => zone.evaluate((e) => e.hasAttribute("data-dragging"));
    const pdf = [["ドロップ.pdf", "application/pdf"]];
    equal("ファイルを受け取る", await drag(zone, "dragover", pdf), true);
    await soon("受け取れる表示にする", dragging, true);
    const box = await zone.boundingBox();
    await drag(zone, "dragleave", pdf, { clientX: box.x + 5, clientY: box.y + 5 });
    await settle(page);
    equal("中の要素に移っても、表示を変えない", await dragging(), true);
    await drag(zone, "dragleave", pdf, { clientX: 0, clientY: 0 });
    await soon("外に出ると、表示を戻す", dragging, false);
    await drag(zone, "dragover", pdf);
    await drag(zone, "drop", [...pdf, ["メモ.txt", "text/plain"]]);
    await soon("ドロップしたファイル", async () => [await dragging(), ...(await state(page))], [
      false,
      ["ドロップ.pdf"],
      ["メモ.txt"],
      ["ドロップ.pdf"],
    ]);
    await drag(zone, "drop", pdf);
    await soon(
      "同じファイルは受け付けない",
      async () => [await names(page, "accepted"), await reasons(page)],
      [["ドロップ.pdf"], ["同じファイルを選択済みです。"]],
    );
    equal(
      "文字のドラッグは受け取らない",
      [await drag(zone, "dragover", []), await dragging()],
      [false, false],
    );
    equal(
      "外にドロップしても、ファイルを開かない",
      await drag(button(page, "送信"), "drop", pdf),
      true,
    );
  });
  await group("無効な欄へのドラッグ", "Markup", async (page) => {
    const disabled = page.locator('[data-part="dropzone"][data-disabled]');
    await drag(disabled, "dragover", [["a.pdf", "application/pdf"]]);
    await drag(disabled, "drop", [["a.pdf", "application/pdf"]]);
    await settle(page);
    equal(
      "受け取らない",
      await disabled.evaluate((e) => [
        e.hasAttribute("data-dragging"),
        e.parentElement.querySelectorAll("li").length,
      ]),
      [false, 0],
    );
  });
}
