// NumberInput の操作。文字の読み取り（parse-number.ts）は React 版と同じファイルなので、代表的なものだけを確かめる
import { pressComposingEnter, settle } from "../../lib/check.mjs";
import { button, isFocused, start } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon }) {
  const field = (page, name) => page.getByRole("textbox", { name, exact: true });
  const shown = (page, name) => field(page, name).inputValue();
  const message = (page, name) => field(page, name).evaluate((e) => e.validationMessage);
  const text = (page, id) => page.getByTestId(id).innerText();

  await group("表示と状態", "Display", async (page) => {
    await soon("桁区切りを付ける", () => shown(page, "金額"), "1,280,000");
    equal(
      "単位は説明として伝わる",
      await field(page, "金額").evaluate((e) =>
        e
          .getAttribute("aria-describedby")
          .split(" ")
          .map((id) => document.getElementById(id)?.textContent ?? id),
      ),
      ["円", "note"],
    );
    equal("スペルチェックをしない", await field(page, "金額").evaluate((e) => e.spellcheck), false);
    equal("Field の読み取り専用", await field(page, "請求金額").evaluate((e) => e.readOnly), true);
    equal("読み取り専用ではない", await field(page, "エラー").evaluate((e) => e.readOnly), false);
    await page.locator('[data-part="unit"]').first().click();
    equal("単位を押すと、欄にフォーカスする", await isFocused(field(page, "金額")), true);
    await field(page, "割引率").fill("１２．５０％");
    await page.keyboard.press("Enter");
    await soon("全角と単位を受け付ける", () => shown(page, "割引率"), "12.5");
    await field(page, "割引率").fill("100.01");
    await soon(
      "max の外は、エラーになる",
      () => message(page, "割引率"),
      "100 以下の数字を入力してください。",
    );
    await field(page, "調整額").fill("△1,234");
    await field(page, "調整額").blur();
    await soon("マイナスを受け付ける", () => shown(page, "調整額"), "-1,234");
  });

  const operate = async (page) => {
    const price = field(page, "単価");
    const now = async () => [await price.inputValue(), await text(page, "price")];
    await price.focus();
    // macOS の Safari と Firefox では、End でカーソルが動かない
    await price.evaluate((e) => e.setSelectionRange(3, 3));
    await page.keyboard.type("5");
    await soon("途中の桁を足しても書き換えず、値は渡す", now, ["1805,000", "1805000"]);
    equal("カーソルは動かない", await price.evaluate((e) => e.selectionStart), 4);
    await page.keyboard.type("x");
    await soon(
      "読めない間は、値を渡さずエラーにする",
      async () => [...(await now()), await message(page, "単価")],
      ["1805x,000", "1805000", "数字を入力してください。"],
    );
    await price.blur();
    await soon(
      "欄を離れると、入力を始める前の値に戻る",
      async () => [...(await now()), await message(page, "単価")],
      ["180,000", "180000", ""],
    );
    await price.fill("4321");
    await page.keyboard.press("Enter");
    await soon("Enter で桁区切りを付ける", now, ["4,321", "4321"]);
    await soon(
      "Enter で送信する",
      () => text(page, "sent"),
      "amount=1280000&price=4321&refused=500",
    );
    await price.fill("20x");
    await button(page, "別の値にする").click();
    await soon(
      "親が値を変えたら、入力の途中の文字を消す",
      async () => [...(await now()), await message(page, "単価"), await isFocused(price)],
      ["50,000", "50000", "", true],
    );

    for (const count of ["1", "2"]) {
      const calls = Number(await text(page, "calls"));
      await field(page, "断る").fill("7000");
      await soon(
        `断っても、入力の途中の文字は残る（${count} 回目）`,
        async () => [await shown(page, "断る"), Number(await text(page, "calls")) > calls],
        ["7000", true],
      );
      await field(page, "断る").blur();
      await soon(
        `断ると、欄を離れたときに元の値に戻る（${count} 回目）`,
        () => shown(page, "断る"),
        "500",
      );
    }

    const amount = field(page, "請求金額");
    await amount.fill("2,000");
    await page.keyboard.press("F2");
    await soon(
      "欄を離れずに送信しても、入力中の値になる",
      () => text(page, "sent"),
      "amount=2000&price=50000&refused=500",
    );
    await amount.fill("77x");
    await page.keyboard.press("F2");
    await settle(page);
    equal(
      "読めない間は送信されない",
      await text(page, "sent"),
      "amount=2000&price=50000&refused=500",
    );
    await button(page, "リセット").click();
    await soon(
      "リセットすると、最初の値に戻る",
      async () => [await shown(page, "請求金額"), ...(await now())],
      ["1,280,000", "180,000", "180000"],
    );
    await button(page, "送信").click();
    await soon(
      "リセットしたあとの送信",
      () => text(page, "sent"),
      "amount=1280000&price=180000&refused=500",
    );
    await amount.fill("");
    await button(page, "送信").click();
    await settle(page);
    equal(
      "必須で未入力なら送信されない",
      [await text(page, "sent"), await amount.evaluate((e) => e.validity.valueMissing)],
      ["amount=1280000&price=180000&refused=500", true],
    );
  };
  await group("入力・送信・リセット", "Form", operate);
  await group(
    "サーバーで描いたあと",
    "Form",
    async (page) => {
      equal("動き始める前も、桁区切りのある値を表示する", await shown(page, "単価"), "180,000");
      await start(page);
      await operate(page);
    },
    { server: true },
  );

  await group("変換を確定する Enter（Safari）", "Form", async (page) => {
    await field(page, "単価").fill("せん");
    await pressComposingEnter(field(page, "単価"));
    await settle(page);
    equal("入力の途中の文字を残す", await shown(page, "単価"), "せん");
    await page.keyboard.press("Enter");
    await soon("次の Enter で、元の値に戻る", () => shown(page, "単価"), "180,000");
  });

  // 変換の操作を再現できるのは Chromium だけ
  if (engine === "chromium")
    await group("日本語入力の変換", "Form", async (page) => {
      const now = async () => [
        await shown(page, "単価"),
        await text(page, "price"),
        await message(page, "単価"),
      ];
      await field(page, "単価").fill("");
      const ime = await page.context().newCDPSession(page);
      const compose = (value) =>
        ime.send("Input.imeSetComposition", {
          text: value,
          selectionStart: value.length,
          selectionEnd: value.length,
        });
      await compose("１２");
      await soon("変換中は渡さない", now, ["１２", "", "数字を入力してください。"]);
      await compose("１２３");
      await soon("変換を続けられる", now, ["１２３", "", "数字を入力してください。"]);
      await ime.send("Input.insertText", { text: "１２３" });
      await soon("確定すると渡す", now, ["１２３", "123", ""]);
      await field(page, "単価").blur();
      await soon("欄を離れると半角になる", () => shown(page, "単価"), "123");
    });
}
