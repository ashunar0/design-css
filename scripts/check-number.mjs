// NumberInput の操作を、確認画面で確かめる。
//   pnpm check:number            3 つのブラウザを同時に動かす
//   pnpm check:number chromium   1 つだけ動かす
import { check, pressComposingEnter, settle } from "./lib/check.mjs";

await check("#number-input", async ({ engine, group, same }) => {
  const section = (page) => page.locator("#number-input");
  const field = (page, name) => section(page).getByRole("textbox", { name, exact: true }).first();
  const value = async (page, name) => JSON.parse(await page.getByTestId(name).innerText());
  /** 文字を入れて欄を離れたあとの、[表示, 使う側の値] */
  const enter = async (page, name, text) => {
    await field(page, name).fill(text);
    await field(page, name).blur();
    return [await field(page, name).inputValue(), await value(page, name)];
  };
  const validity = (page, name) => field(page, name).evaluate((e) => e.validationMessage);

  await group("受け付ける文字", async (page) => {
    for (const [text, shown, number] of [
      ["1234567", "1,234,567", "1234567"],
      ["1,234,567", "1,234,567", "1234567"],
      ["1,2345", "12,345", "12345"],
      ["１，２３４", "1,234", "1234"],
      ["￥1,234", "1,234", "1234"],
      ["¥ 1,234 ", "1,234", "1234"],
      ["1,234円", "1,234", "1234"],
      ["　1,234 円　", "1,234", "1234"],
      ["+5", "5", "5"],
      ["007", "7", "7"],
      ["0", "0", "0"],
      ["1234.00", "1,234", "1234"],
      ["12345678901234567890123", "12,345,678,901,234,567,890,123", "12345678901234567890123"],
    ])
      same(`「${text}」`, await enter(page, "金額", text), [shown, number]);
    await enter(page, "金額", "500");
    for (const text of [
      "あいう",
      "12a",
      "1.2.3",
      "1 2",
      "△1,234",
      "▲1,234",
      "(1,234)",
      "(1,234円)",
      "1e5",
      "--5",
      "1.234,5",
      "円",
      "-",
      ".",
    ])
      same(`「${text}」は元の値に戻る`, await enter(page, "金額", text), ["500", "500"]);
    same("消すと未入力になる", await enter(page, "金額", ""), ["", ""]);
    same("空白だけも未入力", await enter(page, "金額", "  "), ["", ""]);
    for (const [text, shown, number] of [
      ["△1,234", "-1,234", "-1234"],
      ["▲ 1,234", "-1,234", "-1234"],
      ["(1,234)", "-1,234", "-1234"],
      ["（1,234円）", "-1,234", "-1234"],
      ["-¥1,234", "-1,234", "-1234"],
      ["¥-1,234", "-1,234", "-1234"],
      ["ー１２", "-12", "-12"],
      ["-0", "0", "0"],
    ])
      same(`allowNegative「${text}」`, await enter(page, "調整額", text), [shown, number]);
    same("allowNegative「△-5」は読まない", await enter(page, "調整額", "△-5"), ["0", "0"]);
    same("小数", await enter(page, "割引率", "１２．５０％"), ["12.5", "12.5"]);
    same("小数点から始まる", await enter(page, "割引率", ".25"), ["0.25", "0.25"]);
  });

  await group("入力の途中", async (page) => {
    const input = field(page, "金額");
    const now = async () => [await input.inputValue(), await value(page, "金額")];
    await input.focus();
    same("フォーカスしても桁区切りを外さない", await input.inputValue(), "1,280,000");
    await page.keyboard.press("End");
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
    await page.keyboard.type("5");
    same("途中の桁を足しても書き換えず、値は渡す", await now(), ["1,2805,000", "12805000"]);
    same("カーソルは動かない", await input.evaluate((e) => e.selectionStart), 6);
    await page.keyboard.type("x");
    same(
      "読めない間は、値を渡さずエラーにする",
      [...(await now()), await validity(page, "金額")],
      ["1,2805x,000", "12805000", "数字を入力してください。"],
    );
    await input.blur();
    same(
      "欄を離れると、入力を始める前の値に戻る",
      [...(await now()), await validity(page, "金額")],
      ["1,280,000", "1280000", ""],
    );
    await input.fill("4321");
    await page.keyboard.press("Enter");
    same("Enter で桁区切りを付ける", await now(), ["4,321", "4321"]);
    await input.fill("99x");
    await page.keyboard.press("Enter");
    same("Enter のあとの読めない文字は、その値に戻る", await now(), ["4,321", "4321"]);
    await input.hover();
    await input.focus();
    await page.mouse.wheel(0, 100);
    await page.keyboard.press("ArrowUp");
    same("ホイールと ↑ で値が変わらない", await now(), ["4,321", "4321"]);
  });

  await group("貼り付け", async (page) => {
    const input = field(page, "金額");
    // クリップボードは使わず、同じ文字を 1 回で入力する。表計算ソフトは、セルをタブと改行で区切る
    const paste = async (text) => {
      await input.fill("");
      await input.blur();
      await input.focus();
      await page.evaluate((text) => document.execCommand("insertText", false, text), text);
      const error = await validity(page, "金額");
      await input.blur();
      return [await input.inputValue(), await value(page, "金額"), error];
    };
    same("1 つのセル", await paste("1,234,567\n"), ["1,234,567", "1234567", ""]);
    same("右のセルが空の 2 つのセル", await paste("1,234\t\n"), ["1,234", "1234", ""]);
    same("横に並んだ 2 つのセルは、つなげて読まない", await paste("1,234\t5,678\n"), [
      "",
      "",
      "数字を入力してください。",
    ]);
    same("縦に並んだ 2 つのセルは、つなげて読まない", await paste("1,234\n5,678\n"), [
      "",
      "",
      "数字を入力してください。",
    ]);
  });

  await group("変換を確定する Enter（Safari）", async (page) => {
    const input = field(page, "金額");
    await input.fill("せん");
    await pressComposingEnter(input);
    same("入力の途中の文字を残す", await input.inputValue(), "せん");
    await page.keyboard.press("Enter");
    same("次の Enter で、元の値に戻る", await input.inputValue(), "1,280,000");
  });

  // 変換の操作を再現できるのは Chromium だけ
  if (engine === "chromium")
    await group("日本語入力の変換", async (page) => {
      const input = field(page, "金額");
      await input.fill("");
      const ime = await page.context().newCDPSession(page);
      const compose = (text) =>
        ime.send("Input.imeSetComposition", {
          text,
          selectionStart: text.length,
          selectionEnd: text.length,
        });
      await compose("１２");
      same(
        "変換中は渡さない",
        [await input.inputValue(), await value(page, "金額"), await validity(page, "金額")],
        ["１２", "", "数字を入力してください。"],
      );
      await compose("１２３");
      await ime.send("Input.insertText", { text: "１２３" });
      same(
        "確定すると渡す",
        [await input.inputValue(), await value(page, "金額"), await validity(page, "金額")],
        ["１２３", "123", ""],
      );
      await input.blur();
      same("欄を離れると半角になる", await input.inputValue(), "123");
    });

  await group("条件に合わない値", async (page) => {
    const result = async (name, text) => [
      ...(await enter(page, name, text)),
      await validity(page, name),
    ];
    same("0 以上の欄のマイナス", await result("金額", "-1,234"), [
      "-1,234",
      "-1234",
      "0 以上の数字を入力してください。",
    ]);
    same("整数の欄の小数", await result("金額", "1234.5"), [
      "1,234.5",
      "1234.5",
      "整数を入力してください。",
    ]);
    same("小数の桁数", await result("割引率", "1.234"), [
      "1.234",
      "1.234",
      "小数点以下は 2 桁までで入力してください。",
    ]);
    same("末尾の 0 は桁数に数えない", await result("割引率", "1.2000"), ["1.2", "1.2", ""]);
    same("max の外", await result("割引率", "100.01"), [
      "100.01",
      "100.01",
      "100 以下の数字を入力してください。",
    ]);
    same("max と同じ", await result("割引率", "100.00"), ["100", "100", ""]);
    const amount = page.getByTestId("number-form").getByRole("textbox", { name: "請求金額" });
    const check = async (text) => {
      await amount.fill(text);
      return amount.evaluate((e) => e.validationMessage);
    };
    same("min の外", await check("0"), "1 以上の数字を入力してください。");
    same("上限と同じ大きな値", await check("99999999999999999999"), "");
    same(
      "上限より 1 大きい値",
      await check("100000000000000000000"),
      "99,999,999,999,999,999,999 以下の数字を入力してください。",
    );
  });

  await group("使う側からの変更", async (page) => {
    const total = () => page.getByTestId("total").innerText();
    await field(page, "設計").fill("200000");
    same(
      "入力に合わせて合計が変わる",
      [await total(), await field(page, "設計").inputValue()],
      ["¥620,000", "200000"],
    );
    await field(page, "設計").fill("20x");
    await page.getByRole("button", { name: "別の見積書を表示" }).click();
    same(
      "別の値に変わったら、入力の途中の文字を消す",
      [
        await field(page, "設計").inputValue(),
        await field(page, "実装").inputValue(),
        await total(),
        await validity(page, "設計"),
      ],
      ["50,000", "70,000", "¥120,000", ""],
    );
    same(
      "フォーカスは残る",
      await field(page, "設計").evaluate((e) => e === document.activeElement),
      true,
    );
    await field(page, "設計").fill("y");
    await field(page, "設計").blur();
    same(
      "そのあとの読めない文字は、新しい値に戻る",
      await field(page, "設計").inputValue(),
      "50,000",
    );
  });

  await group("送信とリセット", async (page) => {
    const form = page.getByTestId("number-form");
    const amount = form.getByRole("textbox", { name: "請求金額" });
    const output = () => form.locator("output").innerText();
    await amount.focus();
    await page.keyboard.press("Enter");
    same(
      "桁区切りのない値を送信し、無効な欄は送信しない",
      await output(),
      "amount=1280000&tax=128000",
    );
    await amount.fill("2,000");
    await page.keyboard.press("F2");
    same("欄を離れずに送信しても、入力中の値になる", await output(), "amount=2000&tax=128000");
    await amount.fill("3000x");
    await page.keyboard.press("F2");
    same("読めない間は送信されない", await output(), "amount=2000&tax=128000");
    await page.keyboard.press("Enter");
    same(
      "Enter では、フォーカスしたときの値に戻り、送信されない",
      [await amount.inputValue(), await output()],
      ["1,280,000", "amount=2000&tax=128000"],
    );
    await amount.fill("");
    await page.keyboard.press("Enter");
    same(
      "必須で未入力なら送信されない",
      [await output(), await amount.evaluate((e) => e.validity.valueMissing)],
      ["amount=2000&tax=128000", true],
    );
    await amount.fill("77x");
    await form.evaluate((e) => e.reset());
    await settle(page, 100);
    same("リセットすると最初の値に戻る", await amount.inputValue(), "1,280,000");
    await page.keyboard.press("Enter");
    same("リセットしたあとの送信", await output(), "amount=1280000&tax=128000");
    const free = page.getByTestId("novalidate-form");
    const loose = free.getByRole("textbox", { name: "請求金額" });
    await loose.fill("50");
    await loose.fill("50x");
    await page.keyboard.press("F2");
    same(
      "noValidate では、最後に読めた値が送信される",
      await free.locator("output").innerText(),
      "amount=50&tax=128000",
    );
    await loose.fill("60x");
    await free.getByRole("button", { name: "送信" }).click();
    same(
      "noValidate でも、送信ボタンを押すと、入力を始める前の値に戻してから送信する",
      [await loose.inputValue(), await free.locator("output").innerText()],
      ["1,280,000", "amount=1280000&tax=128000"],
    );
  });

  await group("読み上げと状態", async (page) => {
    const described = (name) =>
      field(page, name).evaluate((e) =>
        (e.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((id) => document.getElementById(id)?.innerText),
      );
    same("単位は説明として伝わる", (await described("金額")).includes("円"), true);
    same(
      "数字のキーボードを出す",
      await Promise.all(
        ["金額", "割引率", "調整額"].map((name) => field(page, name).getAttribute("inputmode")),
      ),
      ["numeric", "decimal", null],
    );
    same(
      "読み取り専用",
      await field(page, "金額（読み取り専用）").evaluate((e) => e.readOnly),
      true,
    );
    same("エラー", await field(page, "金額（エラー）").getAttribute("aria-invalid"), "true");
    await section(page).locator('[data-part="unit"]').first().click();
    same(
      "単位を押すと欄にフォーカスする",
      await field(page, "金額").evaluate((e) => e === document.activeElement),
      true,
    );
  });
});
