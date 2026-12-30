// Combobox の短い書き方の操作。開閉やキーの細かい動きは combobox.mjs で確かめる
import { pressComposingEnter, settle } from "../../lib/check.mjs";
import { difference } from "../html.mjs";
import { button, isFocused, open } from "../helpers.mjs";

// 絞り込みで候補が増減すると、描くもの
const ITEMS = ["Item", "ItemText", "ItemIndicator", "Part", "Empty"];

export default async function ({ group, equal, soon, renders, engine }) {
  const input = (page, name) => page.getByRole("combobox", { name, exact: true });
  const option = (page, name) => page.getByRole("option", { name, exact: true });
  const options = (page) => page.getByRole("option").filter({ visible: true }).allInnerTexts();
  /** 入力欄の文字、開閉、強調している候補 */
  const state = async (page, name) => [
    await input(page, name).inputValue(),
    await input(page, name).getAttribute("aria-expanded"),
    await page
      .locator('[role="option"][data-highlighted]')
      .filter({ visible: true })
      .allInnerTexts(),
  ];
  const text = (page, id) => page.getByTestId(id).innerText();
  /** 入力欄の文字を置き換える */
  const type = async (page, name, value) => {
    await input(page, name).focus();
    // 選択した直後は、Zag.js がカーソルを末尾に移す。その前に全選択すると、外れてしまう
    await settle(page);
    await input(page, name).evaluate((e) => e.select());
    await page.keyboard.type(value, { delay: 60 });
  };

  await group("短い書き方と組み立てる書き方", "Pairs", async (page) => {
    await settle(page);
    for (const name of ["標準", "設定あり"]) {
      const [short, composed] = await page
        .locator(`[data-pair="${name}"] > div`)
        .evaluateAll((all) => all.map((e) => e.innerHTML));
      equal(`${name}: 同じ HTML になる`, difference(short, composed), []);
    }
  });

  await group("名前と説明", "Display", async (page) => {
    await settle(page);
    const field = input(page, "担当者");
    equal("Field のラベルが名前になる", await field.count(), 1);
    equal(
      "補足文とエラー文が説明になる",
      await field.evaluate((e) =>
        e
          .getAttribute("aria-describedby")
          .split(" ")
          .map((id) => document.getElementById(id).innerText),
      ),
      ["選択してください", "補足文"],
    );
    equal(
      "必須とエラー",
      await field.evaluate((e) => [e.required, e.getAttribute("aria-invalid")]),
      [true, "true"],
    );
    equal(
      "無効",
      await Promise.all(["無効", "無効な欄"].map((name) => input(page, name).isDisabled())),
      [true, true],
    );
    for (const name of ["読み取り専用", "変更できない欄"]) {
      await input(page, name).click();
      await page.keyboard.press("ArrowDown");
      await settle(page);
      equal(`${name}は開かない`, await state(page, name), ["伊藤", "false", []]);
    }
    await input(page, "標準").click();
    await soon("文字列だけの候補", () => options(page), ["東京", "大阪"]);
    await option(page, "大阪").click();
    await soon("文字列だけの候補を選択する", () => state(page, "標準"), ["大阪", "false", []]);
  });

  await group("選択と絞り込み", "Direct", async (page) => {
    const name = "値を持つ";
    await soon("最初の値", () => state(page, name), ["佐藤", "false", []]);
    await renders("外から値を変える", page, async () => {
      await button(page, "伊藤に変更").click();
      await soon("外から変える", () => state(page, name), ["伊藤", "false", []]);
      await button(page, "選択なしに変更").click();
      await soon("null で未選択にする", () => state(page, name), ["", "false", []]);
    });
    await renders(
      "絞り込む",
      page,
      async () => {
        await type(page, name, "たなか");
        await soon(
          "よみがなで絞り込む",
          async () => [await state(page, name), await options(page)],
          [["たなか", "true", ["Tanaka"]], ["Tanaka"]],
        );
        await type(page, name, "zzz");
        await soon(
          "候補がない",
          async () => [
            await options(page),
            await page.locator('[data-part="empty"]').filter({ visible: true }).allInnerTexts(),
          ],
          [[], ["該当する候補がありません"]],
        );
        await type(page, name, "すず");
        await soon("絞り込み直す", () => options(page), ["鈴木"]);
        await page.keyboard.press("Enter");
        await soon(
          "選択すると、文字列で受け取る",
          async () => [await state(page, name), await text(page, "log")],
          [["鈴木", "false", []], '"suzuki"'],
        );
      },
      ITEMS,
    );
    await renders(
      "選択を解除する",
      page,
      async () => {
        await button(page, "選択を解除").first().click();
        await soon(
          "null を受け取る",
          async () => [await input(page, name).inputValue(), await text(page, "log")],
          ["", "null"],
        );
      },
      ITEMS,
    );
    await type(page, name, "い");
    await pressComposingEnter(input(page, name));
    equal("変換を確定する Enter では選択しない", (await state(page, name)).slice(0, 2), [
      "い",
      "true",
    ]);
    await page.keyboard.press("Enter");
    await soon(
      "そのあとの Enter で選択する",
      async () => [await state(page, name), await text(page, "log")],
      [["伊藤", "false", []], '"ito"'],
    );
    await type(page, name, "す");
    await page.keyboard.press("Backspace");
    await soon("文字をすべて消しても null になる", () => text(page, "log"), "null");
    await page.keyboard.press("Escape");
    await renders("無効にする", page, async () => {
      await button(page, "無効にする").click();
      await soon("無効になる", () => input(page, name).isDisabled(), true);
    });
    await input(page, "変更を断る").click();
    await option(page, "鈴木").click();
    await button(page, "選択なしに変更").focus();
    await soon("断った値は、欄を離れたあとに残らない", () => state(page, "変更を断る"), [
      "佐藤",
      "false",
      [],
    ]);
  });

  await group("閉じた直後の入力", "Direct", async (page) => {
    const name = "任せる";
    await type(page, name, "いとう");
    await soon("絞り込む", () => options(page), ["伊藤"]);
    await page.keyboard.press("Enter");
    await soon("選択する", () => state(page, name), ["伊藤", "false", []]);
    // 閉じたあとの処理が動く前に、次の文字が届くようにする。Playwright から送ると、間隔が空く
    for (const [title, wait] of Object.entries({
      すぐ: "none",
      次のタスク: "task",
      次のフレーム: "frame",
    })) {
      await page.keyboard.press("ArrowDown");
      await soon(`${title}: 開く`, async () => (await state(page, name))[1], "true");
      await input(page, name).evaluate(async (e, wait) => {
        e.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Escape",
            code: "Escape",
            bubbles: true,
            cancelable: true,
          }),
        );
        if (wait === "task") await new Promise((resolve) => setTimeout(resolve));
        if (wait === "frame") await new Promise((resolve) => requestAnimationFrame(resolve));
        e.select();
        document.execCommand("insertText", false, "さ");
      }, wait);
      await settle(page);
      equal(
        `${title}: 入力した文字が、選択中の名前に戻らない`,
        [(await state(page, name)).slice(0, 2), await options(page)],
        [["さ", "true"], ["佐藤"]],
      );
      await page.keyboard.press("Escape");
      await soon(`${title}: 閉じると、選択中の名前に戻る`, () => state(page, name), [
        "伊藤",
        "false",
        [],
      ]);
    }
    await type(page, name, "すず");
    await soon("別の候補に絞り込む", () => options(page), ["鈴木"]);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.type("た");
    await soon(
      "Tab で離れてすぐ戻り、続けて入力できる",
      async () => [(await state(page, name)).slice(0, 2), await options(page)],
      [
        ["た", "true"],
        ["高橋", "Tanaka"],
      ],
    );
  });

  // 変換の操作を再現できるのは Chromium だけ
  if (engine === "chromium")
    await group("日本語入力の変換", "Direct", async (page) => {
      const name = "任せる";
      const session = await page.context().newCDPSession(page);
      const compose = (value) =>
        session.send("Input.imeSetComposition", {
          text: value,
          selectionStart: value.length,
          selectionEnd: value.length,
        });
      await input(page, name).focus();
      for (const value of ["す", "すz", "すず"]) await compose(value);
      await soon(
        "変換中も絞り込む",
        async () => [(await state(page, name)).slice(0, 2), await options(page)],
        [["すず", "true"], ["鈴木"]],
      );
      await compose("すずき");
      await soon(
        "変換を続けられる",
        async () => [(await state(page, name)).slice(0, 2), await options(page)],
        [["すずき", "true"], ["鈴木"]],
      );
      await session.send("Input.insertText", { text: "鈴木" });
      await soon(
        "確定した文字でも絞り込む",
        async () => [(await state(page, name)).slice(0, 2), await options(page)],
        [["鈴木", "true"], ["鈴木"]],
      );
      await page.keyboard.press("Enter");
      await soon("選択する", () => state(page, name), ["鈴木", "false", []]);
    });

  await group("候補の変更", "Direct", async (page) => {
    const name = "任せる";
    await renders(
      "候補を変える",
      page,
      async () => {
        await button(page, "渡辺を追加").click();
        await type(page, name, "わた");
        await soon("足した候補を検索できる", () => options(page), ["渡辺"]);
        await page.keyboard.press("Enter");
        await soon("足した候補を選択する", () => state(page, name), ["渡辺", "false", []]);
        await button(page, "鈴木を削除").click();
        await input(page, "値を持つ").click();
        await soon("候補が減る", () => options(page), ["佐藤", "高橋", "Tanaka", "伊藤"]);
        await page.keyboard.press("Escape");
      },
      ITEMS,
    );
    await soon(
      "選択中の候補がなくなっても、名前は残る",
      async () => [
        await input(page, name).inputValue(),
        await input(page, "値を持つ").inputValue(),
      ],
      ["渡辺", "佐藤"],
    );
    // 入力の途中で候補が変わっても、入力した文字を消さない
    await type(page, name, "いと");
    await button(page, "渡辺を追加").evaluate((e) => e.click());
    await settle(page);
    equal(
      "入力した文字を残す",
      [(await state(page, name)).slice(0, 2), await options(page)],
      [["いと", "true"], ["伊藤"]],
    );
  });

  await group("あとから届く候補", "Late", async (page) => {
    const names = ["値を持つ", "任せる"];
    const shown = () => Promise.all(names.map((name) => input(page, name).inputValue()));
    const sent = () =>
      page.locator("form").evaluate((e) => new URLSearchParams(new FormData(e)).toString());
    await soon("届く前も、値は送信する", async () => [await shown(), await sent()], [
      ["", ""],
      "held=ito&own=sato",
    ]);
    await renders(
      "候補が届く",
      page,
      async () => {
        await button(page, "候補が届く").click();
        await soon("届くと、名前を表示する", async () => [await shown(), await sent()], [
          ["伊藤", "佐藤"],
          "held=ito&own=sato",
        ]);
        await button(page, "名前を変更").click();
        await soon("名前の変更を反映する", async () => [await shown(), await sent()], [
          ["伊藤さん", "佐藤さん"],
          "held=ito&own=sato",
        ]);
      },
      ITEMS,
    );
    await type(page, "任せる", "鈴");
    await soon("入力の途中", () => options(page), ["鈴木さん"]);
    await button(page, "候補が届く").evaluate((e) => e.click());
    await soon(
      "入力の途中で名前が変わっても、入力した文字を残す",
      async () => [(await state(page, "任せる")).slice(0, 2), await options(page)],
      [["鈴", "true"], ["鈴木"]],
    );
    await page.keyboard.press("Escape");
    await soon("閉じると、変わったあとの名前になる", () => shown(), ["伊藤", "佐藤"]);
  });

  await group("フォーム", "Form", async (page) => {
    const send = async () => {
      await button(page, "送信").click();
      await settle(page);
      return text(page, "sent");
    };
    equal("必須の欄が空なら、送信しない", await send(), "");
    await input(page, "必須").click();
    await option(page, "東京").click();
    equal("最初の値", await send(), "own=sato&must=東京");
    for (const name of ["任せる", "値を持つ"]) {
      await type(page, name, "たなか");
      await soon(`${name}: 絞り込む`, () => options(page), ["Tanaka"]);
      await page.keyboard.press("Enter");
    }
    equal("選択した値", await send(), "own=tanaka&held=tanaka&must=東京");
    await type(page, "任せる", "すず");
    await button(page, "リセット").click();
    await soon(
      "リセットで最初の値に戻る",
      async () => [
        await input(page, "任せる").inputValue(),
        await input(page, "値を持つ").inputValue(),
        await input(page, "必須").inputValue(),
      ],
      ["佐藤", "", ""],
    );
    await soon("値の変化を受け取る", () => text(page, "calls"), "[tanaka][sato]");
  });

  await group("Dialog の中", "Places", async (page) => {
    await button(page, "Dialog を開く").click();
    await soon("Dialog を開く", () => open(page).count(), 1);
    await input(page, "担当者").click();
    await soon("一覧を開く", async () => (await state(page, "担当者"))[1], "true");
    await page.keyboard.press("Escape");
    await soon(
      "Esc は一覧だけを閉じる",
      async () => [
        (await state(page, "担当者"))[1],
        await open(page).count(),
        await isFocused(input(page, "担当者")),
      ],
      ["false", 1, true],
    );
  });
}
