// Combobox の操作
import { pressComposingEnter, settle, slowFrames } from "../../lib/check.mjs";
import { button, isFocused, open, recordEvents } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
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
  const all = ["佐藤", "鈴木", "高橋", "Tanaka", "伊藤"];
  const type = (page, value) => page.keyboard.type(value, { delay: 60 });

  await group("Combobox の名前と説明", "Display", async (page) => {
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
      "無効",
      await Promise.all(["無効", "無効な欄"].map((name) => input(page, name).isDisabled())),
      [true, true],
    );
    await input(page, "読み取り専用").click();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    equal("読み取り専用は開かない", (await state(page, "読み取り専用"))[1], "false");
    equal(
      "無効と読み取り専用では、Tag を外せない",
      await page.getByRole("button", { name: "を外す" }).count(),
      2,
    );
    await page.getByText("担当者", { exact: true }).click();
    await settle(page);
    equal(
      "ラベルを押すと、フォーカスだけを移す",
      [await isFocused(field), await field.getAttribute("aria-expanded")],
      [true, "false"],
    );
  });

  await group("Combobox の選択", "Behavior", async (page) => {
    const name = "任せる";
    await input(page, name).click();
    await soon(
      "押すと、全件を表示する",
      async () => [await state(page, name), await options(page)],
      [["", "true", []], all],
    );
    await option(page, "鈴木").click();
    await soon("候補を押すと選択して閉じる", () => state(page, name), ["鈴木", "false", []]);
    equal("入力欄にフォーカスが残る", await isFocused(input(page, name)), true);
    equal(
      "開閉と値の通知",
      [await text(page, "opens"), await text(page, "values")],
      ["開閉", "[suzuki]"],
    );
    await page.keyboard.press("ArrowDown");
    await soon("↓ で開くと、選択中の候補を強調する", () => state(page, name), [
      "鈴木",
      "true",
      ["鈴木"],
    ]);
    await page.keyboard.press("ArrowDown");
    await soon("無効な候補を飛ばす", () => state(page, name), ["鈴木", "true", ["Tanaka"]]);
    await page.keyboard.press("Escape");
    await soon("Esc で閉じる", () => state(page, name), ["鈴木", "false", []]);
    await page.getByRole("button", { name: "選択を解除" }).click();
    await soon(
      "解除する",
      async () => [await input(page, name).inputValue(), await text(page, "values")],
      ["", "[suzuki][]"],
    );
  });

  await group("Combobox の絞り込み", "Behavior", async (page) => {
    /** 選択の直後は、Zag.js がカーソルを末尾に移すので、待ってから全体を選択する */
    const selectAll = async () => {
      await settle(page);
      await page.keyboard.press("ControlOrMeta+a");
    };
    const name = "任せる";
    await input(page, name).focus();
    await type(page, "たなか");
    await soon(
      "よみがなで絞り込み、先頭を強調する",
      async () => [await state(page, name), await options(page)],
      [["たなか", "true", ["Tanaka"]], ["Tanaka"]],
    );
    await page.keyboard.press("Enter");
    await soon("Enter で選択する", () => state(page, name), ["Tanaka", "false", []]);
    await selectAll();
    await type(page, "ｔａｎ");
    await soon("全角と半角、大文字と小文字を区別しない", () => options(page), ["Tanaka"]);
    await selectAll();
    await type(page, "zzz");
    await soon(
      "候補がないときの文を表示する",
      async () => [
        await options(page),
        await page.locator('[data-part="empty"]').filter({ visible: true }).allInnerTexts(),
      ],
      [[], ["該当する候補がありません"]],
    );
    await page.keyboard.press("Tab");
    await soon("欄を離れると、選択中の名前に戻る", () => state(page, name), [
      "Tanaka",
      "false",
      [],
    ]);
    await input(page, name).focus();
    await selectAll();
    await type(page, "サトウ");
    await soon(
      "ひらがなとカタカナを区別しない",
      async () => [await options(page), (await state(page, name))[2]],
      [["佐藤"], ["佐藤"]],
    );
    await page.keyboard.press("Tab");
    await soon("Tab で、強調している候補を選択する", () => state(page, name), [
      "佐藤",
      "false",
      [],
    ]);
    await input(page, name).focus();
    await selectAll();
    await page.keyboard.press("Backspace");
    await soon(
      "文字をすべて消すと、選択を解除する",
      async () => (await text(page, "values")).endsWith("[]"),
      true,
    );
    await page.keyboard.press("Escape");
    await type(page, "い");
    await soon("続けて入力できる", () => options(page), ["伊藤"]);
    await pressComposingEnter(input(page, name));
    equal("変換を確定する Enter では選択しない", (await state(page, name)).slice(0, 2), [
      "い",
      "true",
    ]);
  });

  await group("Combobox に速く入力する", "Behavior", async (page) => {
    /**
     * ページの中で、決まった間隔で入力し、最後に Enter を押す。Playwright から 1 文字ずつ送ると、間隔が延びるため。
     * ime は、日本語の変換を確定する Enter のすぐあとに、もう一度 Enter を押す
     */
    const enter = (name, options) =>
      input(page, name).evaluate(async (e, { interval, click, ime }) => {
        const wait = () => new Promise((resolve) => setTimeout(resolve, interval));
        const press = (init) =>
          e.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "Enter",
              code: "Enter",
              bubbles: true,
              cancelable: true,
              ...init,
            }),
          );
        e.focus();
        e.select();
        if (click) {
          // 開いたときの強調は次のフレームで行われる。必ず 2 文字目と 3 文字目の間に届くようにする
          const original = window.requestAnimationFrame;
          window.requestAnimationFrame = (run) =>
            setTimeout(() => run(performance.now()), interval * 2.5);
          // 欄の外を示す座標のクリックは、ラベルを押したものと見なされ、開かない
          const { x, y } = e.getBoundingClientRect();
          e.dispatchEvent(
            new MouseEvent("click", {
              bubbles: true,
              cancelable: true,
              clientX: x + 5,
              clientY: y + 5,
            }),
          );
          await wait();
          window.requestAnimationFrame = original;
        }
        if (ime) e.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
        for (const letter of "さとう") {
          document.execCommand("insertText", false, letter);
          await wait();
        }
        if (ime) {
          press({ keyCode: 229, isComposing: true });
          e.dispatchEvent(
            new CompositionEvent("compositionend", { bubbles: true, data: "さとう" }),
          );
          await wait();
        }
        press({ keyCode: 13 });
      }, options);
    const clear = async () => {
      await button(page, "伊藤に変更").click();
      await soon("前の値に戻す", () => state(page, "値を持つ"), ["伊藤", "false", []]);
    };
    for (const interval of [10, 30, 50])
      for (const [title, options] of Object.entries({
        閉じた状態から: {},
        クリックで開いて: { click: true },
        変換を確定して: { ime: true },
        "クリックで開き、変換を確定して": { click: true, ime: true },
      })) {
        await clear();
        await enter("値を持つ", { interval, ...options });
        await soon(
          `${interval}ms の間隔、${title}入力: Enter で選択する`,
          async () => [await state(page, "値を持つ"), await text(page, "value")],
          [["佐藤", "false", []], "sato"],
        );
      }
  });

  await group("Combobox の一覧を開いてすぐ Tab を押す", "Behavior", async (page) => {
    // Zag.js がフォーカスの移動を検知し始めるのは、開いてから数フレームあと。必ずその前に Tab が届くようにする
    await slowFrames(page, 300);
    // WebKit の Hono 版で 1 回だけ、「すずき」を入力しても開かなかった。原因がわからないので、また起きたら記録を出す
    const events = await recordEvents(page);
    const name = "任せる";
    const press = async (value) => {
      await input(page, name).focus();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.insertText(value);
      await soon(`「${value}」を入力すると開く`, async () => (await state(page, name))[1], "true");
      if ((await state(page, name))[1] !== "true")
        equal(
          `「${value}」: 開かなかったときの記録`,
          [...(await events()), `onOpenChange: ${await text(page, "opens")}`],
          [],
        );
      await page.keyboard.press("Tab");
    };
    await press("サトウ");
    await soon(
      "候補を選択して閉じる",
      async () => [(await state(page, name)).slice(0, 2), await isFocused(input(page, name))],
      [["佐藤", "false"], false],
    );
    equal("開閉の通知は 1 回ずつ", await text(page, "opens"), "開閉");
    await press("zzz");
    await soon(
      "候補がなければ、選択中の名前に戻して閉じる",
      async () => (await state(page, name)).slice(0, 2),
      ["佐藤", "false"],
    );
    const clear = page.getByRole("button", { name: "選択を解除" });
    await clear.evaluate((e) => (e.tabIndex = 0));
    await press("すずき");
    await soon(
      "欄の中のボタンに移った場合は、閉じない",
      async () => [(await state(page, name)).slice(0, 2), await isFocused(clear)],
      [["鈴木", "true"], true],
    );
  });

  await group("フォーカスが移らない Alt+Tab", "Behavior", async (page) => {
    // Firefox は、Alt を付けた Tab では移らない。Windows では、ウィンドウが切り替わる。移る場合の検査は open-state.mjs
    const name = "値を持つ";
    const press = async () => {
      await input(page, name).focus();
      await settle(page);
      await page.keyboard.press("ControlOrMeta+a");
      await type(page, "すずき");
      await soon("候補を強調する", async () => (await state(page, name))[2], ["鈴木"]);
      // ブラウザの標準の動作が起きないので、どのブラウザでも移らない
      await input(page, name).evaluate((e) =>
        e.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Tab",
            code: "Tab",
            altKey: true,
            bubbles: true,
            cancelable: true,
          }),
        ),
      );
      await settle(page);
      equal(
        "候補を選択せず、入力した文字を残す",
        [await state(page, name), await text(page, "value")],
        [["すずき", "true", ["鈴木"]], "sato"],
      );
    };
    const reverted = (title) =>
      soon(title, async () => [(await state(page, name)).slice(0, 2), await text(page, "value")], [
        ["佐藤", "false"],
        "sato",
      ]);
    await press();
    // 開いた一覧は下の欄に重なるので、上の欄を押す
    await input(page, "任せる").click();
    await reverted("そのあとほかの欄をクリックすると、元の名前に戻る");
    await page.keyboard.press("Escape");
    await press();
    await page.keyboard.press("Shift+Tab");
    await reverted("そのあと Shift+Tab で離れると、元の名前に戻る");
    // ウィンドウが切り替わると、移った先のない blur が届く。keyup は届かないことがある
    await press();
    await input(page, name).evaluate((e) => e.blur());
    await reverted("ウィンドウが切り替わると、元の名前に戻る");
    await input(page, name).focus();
    await input(page, "任せる").click();
    await reverted("戻ってからほかの欄をクリックしても、選択しない");
  });

  await group("Combobox の値", "Behavior", async (page) => {
    const name = "値を持つ";
    await button(page, "伊藤に変更").click();
    await soon("外から変える", () => state(page, name), ["伊藤", "false", []]);
    await input(page, name).click();
    await option(page, "佐藤").click();
    await soon(
      "onValueChange で値を受け取る",
      async () => [await input(page, name).inputValue(), await text(page, "value")],
      ["佐藤", "sato"],
    );
    await button(page, "選択なしに変更").click();
    await soon("空にする", () => input(page, name).inputValue(), "");
    await input(page, "変更を断る").click();
    await option(page, "鈴木").click();
    await soon("変更を断ると閉じる", async () => (await state(page, "変更を断る"))[1], "false");
    await button(page, "選択なしに変更").focus();
    await soon(
      "断った値は、欄を離れたあとに残らない",
      () => input(page, "変更を断る").inputValue(),
      "佐藤",
    );
  });

  await group("Combobox の候補があとから届く", "Late", async (page) => {
    const names = () =>
      Promise.all(["一人", "複数", "自由"].map((name) => input(page, name).inputValue()));
    await soon("届く前", names, ["", "", "山田"]);
    await button(page, "候補が届く").click();
    await soon("届くと、選択中の名前を表示する", names, ["佐藤", "", "山田"]);
    await button(page, "名前を変更").click();
    await soon("名前の変更を反映する", names, ["佐藤さん", "", "山田"]);
    await input(page, "一人").click();
    await page.keyboard.press("ControlOrMeta+a");
    await type(page, "鈴");
    await soon("入力の途中", () => options(page), ["鈴木さん"]);
    await button(page, "候補が届く").evaluate((e) => e.click());
    await soon(
      "入力の途中で名前が変わっても、入力した文字を残す",
      async () => [(await state(page, "一人")).slice(0, 2), await options(page)],
      [["鈴", "true"], ["鈴木"]],
    );
    await page.keyboard.press("Escape");
    await soon(
      "閉じると、変わったあとの名前になる",
      () => input(page, "一人").inputValue(),
      "佐藤",
    );
  });

  await group("Combobox のフォーム", "Form", async (page) => {
    const send = async () => {
      await button(page, "送信").click();
      await settle(page);
      return text(page, "sent");
    };
    equal("最初の値", await send(), "one=sato&many=sato&custom=山田");
    await input(page, "一人").click();
    await option(page, "伊藤").click();
    await input(page, "複数").click();
    await option(page, "鈴木").click();
    await soon(
      "Tag が増え、一覧は開いたまま",
      async () => [
        await page.locator('[data-scope="tag"][data-part="root"]').allInnerTexts(),
        (await state(page, "複数"))[1],
      ],
      [["佐藤", "鈴木"], "true"],
    );
    await page.keyboard.press("Escape");
    await input(page, "自由").fill("候補にない人");
    await page.keyboard.press("Escape");
    equal("選択した値", await send(), "one=ito&many=sato&many=suzuki&custom=候補にない人");
    await button(page, "「佐藤」を外す").click();
    await soon(
      "Tag を外すと、入力欄にフォーカスが移る",
      async () => [
        await page.locator('[data-scope="tag"][data-part="root"]').allInnerTexts(),
        await isFocused(input(page, "複数")),
      ],
      [["鈴木"], true],
    );
    await page.keyboard.press("Escape");
    await button(page, "リセット").click();
    await soon(
      "リセットで最初の値に戻る",
      async () => [
        await input(page, "一人").inputValue(),
        await page.locator('[data-scope="tag"][data-part="root"]').allInnerTexts(),
        await input(page, "自由").inputValue(),
      ],
      ["佐藤", ["佐藤"], "山田"],
    );
    equal("戻した値を送信する", await send(), "one=sato&many=sato&custom=山田");
  });

  await group("Dialog の中の Combobox", "Places", async (page) => {
    await button(page, "Dialog を開く").click();
    await soon("Dialog を開く", () => open(page).count(), 1);
    const contents = () => page.locator('[data-scope="combobox"][data-part="content"]').count();
    await input(page, "担当者").click();
    await soon("Dialog の中で開く", () => options(page), all);
    await page.keyboard.press("Escape");
    await soon(
      "Esc は一覧だけを閉じ、unmountOnExit で中身が消える",
      async () => [(await state(page, "担当者"))[1], await contents(), await open(page).count()],
      ["false", 0, 1],
    );
    await page.keyboard.press("ArrowDown");
    await soon("開き直す", async () => (await state(page, "担当者")).slice(1), ["true", ["佐藤"]]);
    await page.keyboard.press("Enter");
    await soon(
      "選択しても、Dialog は開いたまま",
      async () => [await input(page, "担当者").inputValue(), await open(page).count()],
      ["佐藤", 1],
    );
  });
}
