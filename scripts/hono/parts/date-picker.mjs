// DatePicker の操作。文字の読み取り（parse-date.ts）は React 版と同じファイルなので、代表的なものだけを確かめる
import { pressComposingEnter, settle } from "../../lib/check.mjs";
import { compareHtml } from "../compare-html.mjs";
import {
  button,
  focused as focusedName,
  hold,
  isFocused,
  open as openDialogs,
  start,
} from "../helpers.mjs";

const tokyo = { now: "2026-12-29T03:00:00Z", timezoneId: "Asia/Tokyo" }; // 日本では 12/29 の昼

export default async function ({ engine, group, equal, soon, renders }) {
  const same = compareHtml(engine, equal);
  const input = (page, name) => page.getByRole("textbox", { name, exact: true });
  const trigger = (page, name) =>
    page.getByRole("button", { name: `${name} カレンダーを開く`, exact: true });
  const calendar = (page) => page.locator('[data-scope="date-picker"][data-part="content"]');
  const part = (page, name) => calendar(page).locator(`[data-part="${name}"]`);
  const title = (page) => part(page, "view-trigger").innerText();
  const cells = (page) => part(page, "table-cell-trigger");
  const day = (page, value) =>
    calendar(page).locator(
      `[data-part="table-cell-trigger"][data-value="${value}"]:not([data-outside-range])`,
    );
  const text = (page, id) => page.getByTestId(id).innerText();
  /** フォーカスのある日か、部品の名前 */
  const focused = (page) =>
    page.evaluate(
      () => document.activeElement?.dataset.value ?? document.activeElement?.dataset.part ?? null,
    );
  const open = async (page, name) => {
    await trigger(page, name).click();
    await calendar(page).locator("[data-focus]:focus").waitFor();
    // 外側のクリックの監視の登録を待つ。理由は scripts/check-date.mjs の open を参照
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
  };
  const enter = async (page, name, value) => {
    await input(page, name).fill(value);
    await input(page, name).blur();
  };
  const press = async (page, ...keys) => {
    for (const key of keys) {
      await page.keyboard.press(key);
      await settle(page);
    }
  };

  await group(
    "名前と状態",
    "Display",
    async (page) => {
      await settle(page);
      equal(
        "開く前は、カレンダーを描かない",
        await page.locator('[data-part="positioner"]').count(),
        0,
      );
      equal(
        "Label が名前になる",
        await Promise.all(
          ["空", "期間 開始日", "期間 終了日", "支払期限"].map((name) => input(page, name).count()),
        ),
        [1, 1, 1, 1],
      );
      equal(
        "ボタンの名前",
        await Promise.all(["空", "期間", "支払期限"].map((name) => trigger(page, name).count())),
        [1, 1, 1],
      );
      equal(
        "直接渡した名前を使う",
        [
          await input(page, "名前を直接渡す").count(),
          await button(page, "名前を直接渡したボタン").count(),
        ],
        [1, 1],
      );
      equal(
        "値の表示",
        await Promise.all(
          [
            "空",
            "値あり",
            "期間 開始日",
            "期間 終了日",
            "片方だけの期間 開始日",
            "片方だけの期間 終了日",
          ].map((name) => input(page, name).inputValue()),
        ),
        ["", "2026/12/28", "2026/12/08", "2026/12/24", "", "2026/12/24"],
      );
      equal(
        "無効",
        await Promise.all(
          [
            input(page, "無効"),
            trigger(page, "無効"),
            input(page, "無効な欄 開始日"),
            trigger(page, "無効な欄"),
          ].map((e) => e.isDisabled()),
        ),
        [true, true, true, true],
      );
      equal(
        "読み取り専用",
        await Promise.all(
          ["空", "読み取り専用", "変更できない欄"].map((name) =>
            input(page, name).evaluate((e) => e.readOnly),
          ),
        ),
        [false, true, true],
      );
      equal(
        "エラーと必須",
        await input(page, "支払期限").evaluate((e) => [
          e.getAttribute("aria-invalid"),
          e.required,
          e.spellcheck,
          e
            .getAttribute("aria-describedby")
            .split(" ")
            .map((id) => document.getElementById(id).innerText),
        ]),
        ["true", true, false, ["入力してください", "補足文"]],
      );
      equal(
        "エラーでなければ aria-invalid を付けない",
        await input(page, "空").getAttribute("aria-invalid"),
        null,
      );
      equal(
        "送信用の欄",
        await page
          .locator('input[type="hidden"]')
          .evaluateAll((all) =>
            all.map((e) => [e.name, e.value, e.getAttribute("form"), e.disabled]),
          ),
        [
          ["issued", "2026-12-28", null, false],
          ["period", "2026-12-08", "other", false],
          ["period", "2026-12-24", "other", false],
          ["disabled", "2026-12-28", null, true],
        ],
      );
      equal(
        "Root に渡した属性",
        await page
          .getByTestId("issued")
          .evaluate((e) => [e.id, e.className, e.style.width, e.dataset.scope, e.dataset.part]),
        ["issued", "wide", "240px", "date-picker", "root"],
      );
      await page.getByText("空", { exact: true }).click();
      await soon("Label を押すと、入力欄に移る", () => isFocused(input(page, "空")), true);
      equal("Label ではカレンダーを開かない", await calendar(page).count(), 0);
    },
    tokyo,
  );

  const typing = async (page) => {
    const field = input(page, "値を持つ");
    await field.focus();
    await field.evaluate((e) => e.setSelectionRange(10, 10));
    await page.keyboard.press("Backspace");
    await soon(
      "入力の途中は値を変えない",
      async () => [await field.inputValue(), await text(page, "value")],
      ["2026/12/2", '["2026-12-28"]'],
    );
    await page.keyboard.type("5");
    await page.keyboard.press("Enter");
    await soon("Enter で確定", async () => [await field.inputValue(), await text(page, "value")], [
      "2026/12/25",
      '["2026-12-25"]',
    ]);
    await field.evaluate((e) => e.setSelectionRange(3, 3));
    await page.keyboard.type("x");
    await settle(page);
    equal(
      "途中に入力しても、カーソルは動かない",
      await field.evaluate((e) => [e.value, e.selectionStart]),
      ["202x6/12/25", 4],
    );
    await pressComposingEnter(field);
    equal("変換を確定する Enter では、確定しない", await field.inputValue(), "202x6/12/25");
    await field.blur();
    await soon(
      "解釈できない文字は、欄を離れると元の値に戻る",
      () => field.inputValue(),
      "2026/12/25",
    );
    await enter(page, "値を持つ", "２０２７年１月５日");
    await soon("全角と年月日", async () => [await field.inputValue(), await text(page, "value")], [
      "2027/01/05",
      '["2027-01-05"]',
    ]);
    await field.fill("2027/01");
    await button(page, "別の値にする").click();
    await soon(
      "使う側が値を変える",
      async () => [await field.inputValue(), await text(page, "value")],
      ["2027/03/05", '["2027-03-05"]'],
    );
    await open(page, "値を持つ");
    equal("変えた月を開く", [await title(page), await focused(page)], ["2027年3月", "2027-03-05"]);
    await day(page, "2027-03-20").click();
    await soon(
      "選択すると閉じて、ボタンに戻る",
      async () => [
        await field.inputValue(),
        await text(page, "value"),
        await calendar(page).count(),
        await focused(page),
      ],
      ["2027/03/20", '["2027-03-20"]', 0, "trigger"],
    );
    await button(page, "空にする").click();
    await soon("使う側が空にする", () => field.inputValue(), "");
    await open(page, "値を持つ");
    equal(
      "空なら、今日の月を開く",
      [await title(page), await focused(page)],
      ["2026年12月", "2026-12-29"],
    );
    await press(page, "Escape");
    await field.fill("2026/12/3");
    await field.fill("");
    await soon("文字をすべて消すと、すぐに解除する", () => text(page, "value"), "[]");
  };
  await group("入力と、使う側の値", "Values", typing, tokyo);

  // 変換の操作を再現できるのは Chromium だけ
  if (engine === "chromium")
    await group(
      "日本語入力の変換",
      "Values",
      async (page) => {
        const field = input(page, "値を持つ");
        const now = async () => [await field.inputValue(), await text(page, "value")];
        await field.fill("");
        const ime = await page.context().newCDPSession(page);
        for (const value of ["２０２７", "２０２７年１月"]) {
          await ime.send("Input.imeSetComposition", {
            text: value,
            selectionStart: value.length,
            selectionEnd: value.length,
          });
          await soon(`変換を続けられる: ${value}`, now, [value, "[]"]);
        }
        await ime.send("Input.insertText", { text: "２０２７年１月５日" });
        await soon("確定しても、欄を離れるまで日付に変えない", now, ["２０２７年１月５日", "[]"]);
        await field.blur();
        await soon("欄を離れると日付になる", now, ["2027/01/05", '["2027-01-05"]']);
      },
      tokyo,
    );

  await group(
    "signal のまま渡した値",
    "Direct",
    async (page) => {
      const field = input(page, "直接");
      const state = () =>
        Promise.all([field.inputValue(), page.locator('input[type="hidden"]').inputValue()]);
      await renders("外から値を変える", page, async () => {
        await button(page, "値を変える").click();
        await soon("外から値を変える", state, ["2027/03/05", "2027-03-05"]);
      });
      await renders("入力して確定する", page, async () => {
        await enter(page, "直接", "2027/3/10");
        await soon("入力して確定する", state, ["2027/03/10", "2027-03-10"]);
      });
      await renders("エラーにする", page, async () => {
        await button(page, "エラーにする").click();
        await soon(
          "エラーと必須になる",
          () =>
            field.evaluate((e) => [
              e.getAttribute("aria-invalid"),
              e.required,
              e.parentElement.hasAttribute("data-invalid"),
            ]),
          ["true", true, true],
        );
      });
      await renders("最小を変える", page, async () => {
        await button(page, "最小を変える").click();
        await enter(page, "直接", "2027/3/2");
        await soon("変えたあとの最小で確かめる", state, ["2027/03/10", "2027-03-10"]);
      });
      await open(page, "直接");
      equal(
        "変えたあとの最小で、選択できない日が決まる",
        await Promise.all(
          ["2027-03-02", "2027-03-03"].map((value) =>
            day(page, value)
              .getAttribute("aria-label")
              .then((name) => name.includes("選択不可")),
          ),
        ),
        [true, false],
      );
      await renders("月の中を移る", page, async () => {
        await press(page, "ArrowRight", "ArrowDown");
        await soon("月の中を移る", () => focused(page), "2027-03-18");
      });
      await press(page, "Enter");
      await soon("カレンダーで選択する", state, ["2027/03/18", "2027-03-18"]);
      await renders("読み取り専用と無効にする", page, async () => {
        await button(page, "読み取り専用にする").click();
        await soon("読み取り専用になる", () => field.evaluate((e) => e.readOnly), true);
        await button(page, "無効にする").click();
        await soon(
          "無効になる",
          () =>
            Promise.all([
              field.isDisabled(),
              trigger(page, "直接").isDisabled(),
              page.locator('input[type="hidden"]').isDisabled(),
            ]),
          [true, true, true],
        );
      });
    },
    tokyo,
  );

  await group(
    "変更を断る",
    "Values",
    async (page) => {
      for (const count of [1, 2]) {
        await enter(page, "断る", "2026/12/20");
        await soon(
          `入力を断ると、元の値に戻る（${count} 回目）`,
          async () => [await input(page, "断る").inputValue(), await text(page, "calls")],
          ["2026/12/10", `${count}`],
        );
      }
      for (const count of [3, 4]) {
        await open(page, "断る");
        await day(page, "2026-12-15").click();
        await soon(
          `カレンダーの選択を断っても、閉じて元の値のまま（${count - 2} 回目）`,
          async () => [
            await input(page, "断る").inputValue(),
            await text(page, "calls"),
            await calendar(page).count(),
          ],
          ["2026/12/10", `${count}`, 0],
        );
      }
    },
    tokyo,
  );

  await group(
    "カレンダーのキーボード操作",
    "Values",
    async (page) => {
      await enter(page, "任せる", "2026/12/28");
      await trigger(page, "任せる").focus();
      await press(page, "Enter");
      await soon("Enter で開き、選択中の日に移る", () => focused(page), "2026-12-28");
      equal(
        "名前",
        [
          await calendar(page).getAttribute("aria-label"),
          await calendar(page).getByRole("grid").getAttribute("aria-label"),
          (await day(page, "2026-12-28").getAttribute("aria-label")).replace(" ", ""),
          (await day(page, "2026-12-29").getAttribute("aria-label")).replace(" ", ""),
        ],
        ["カレンダー", "2026年12月", "2026年12月28日月曜日、選択中", "2026年12月29日火曜日、今日"],
      );
      equal(
        "ボタンの状態",
        await page
          .locator('[data-part="trigger"][aria-expanded="true"]')
          .evaluate((e) => [
            e.getAttribute("aria-label"),
            e.getAttribute("aria-haspopup"),
            document.getElementById(e.getAttribute("aria-controls"))?.dataset.part,
          ]),
        ["カレンダーを閉じる", "grid", "content"],
      );
      same("日の表", await page.locator('[data-part="positioner"]').innerHTML());
      for (const [key, expected] of [
        ["ArrowRight", "2026-12-29"],
        ["ArrowDown", "2027-01-05"],
        ["ArrowLeft", "2027-01-04"],
        ["ArrowUp", "2026-12-28"],
        ["PageDown", "2027-01-28"],
        ["Home", "2027-01-01"],
        ["End", "2027-01-31"],
        ["PageUp", "2026-12-31"],
        ["Shift+PageUp", "2025-12-31"],
      ]) {
        await press(page, key);
        await soon(key, () => focused(page), expected);
      }
      equal(
        "Tab で移れる日は 1 つ",
        await calendar(page).locator('[data-part="table-cell-trigger"][tabindex="0"]').count(),
        1,
      );
      await press(page, "Enter");
      await soon(
        "Enter で選択して閉じる",
        async () => [
          await input(page, "任せる").inputValue(),
          await calendar(page).count(),
          await focused(page),
        ],
        ["2025/12/31", 0, "trigger"],
      );
      await press(page, "Space", "ArrowLeft", "Space");
      await soon(
        "Space で開いて選択する",
        async () => [await input(page, "任せる").inputValue(), await calendar(page).count()],
        ["2025/12/30", 0],
      );
      equal(
        "変更の通知は、変わったときに 1 回ずつ",
        await text(page, "log"),
        "2026-12-28,2025-12-31,2025-12-30",
      );

      await trigger(page, "任せる").focus();
      await hold(page);
      await soon(
        "長押しでは、開くだけで選択しない",
        async () => [
          await calendar(page).count(),
          await input(page, "任せる").inputValue(),
          await text(page, "log"),
        ],
        [1, "2025/12/30", "2026-12-28,2025-12-31,2025-12-30"],
      );
      await press(page, "Escape");
      await soon(
        "Esc で閉じて、ボタンに戻る",
        async () => [await calendar(page).count(), await focused(page)],
        [0, "trigger"],
      );
    },
    tokyo,
  );

  await group(
    "月と年の表",
    "Values",
    async (page) => {
      await open(page, "値を持つ");
      await part(page, "next-trigger").click();
      await soon("次の月", () => title(page), "2027年1月");
      equal(
        "移動した月を読み上げる",
        await calendar(page).locator('[aria-live="polite"]').innerText(),
        "2027年1月",
      );
      await part(page, "prev-trigger").click();
      await part(page, "view-trigger").click();
      await soon(
        "月の表",
        async () => [await title(page), (await cells(page).allInnerTexts()).join()],
        ["2026年", "1月,2月,3月,4月,5月,6月,7月,8月,9月,10月,11月,12月"],
      );
      await soon("今の月にフォーカスが移る", () => focused(page), "12");
      equal(
        "セルは 1 列ずつ",
        await part(page, "table-cell").evaluateAll((all) =>
          all.every((e) => !e.hasAttribute("colspan")),
        ),
        true,
      );
      same("月の表", await page.locator('[data-part="positioner"]').innerHTML());
      await press(page, "ArrowLeft", "ArrowUp");
      equal("矢印キーで月を移る", await focused(page), "7");
      await part(page, "view-trigger").click();
      await soon(
        "年の表",
        async () => [await title(page), await cells(page).count(), await focused(page)],
        ["2020年〜2029年", 10, "2026"],
      );
      same("年の表", await page.locator('[data-part="positioner"]').innerHTML());
      equal("年の表の見出しは押せない", await part(page, "view-trigger").isDisabled(), true);
      await part(page, "next-trigger").click();
      await soon("次の 10 年", () => title(page), "2030年〜2039年");
      await calendar(page).getByText("2032年", { exact: true }).click();
      await soon("年を選択すると、月の表に戻る", () => title(page), "2032年");
      await calendar(page).getByText("2月", { exact: true }).click();
      await soon("月を選択すると、日の表に戻る", () => title(page), "2032年2月");
      await part(page, "view-trigger").click();
      await press(page, "Escape");
      await soon(
        "閉じると、カレンダーを消す",
        () => page.locator('[data-part="positioner"]').count(),
        0,
      );
      await open(page, "値を持つ");
      equal(
        "開き直すと、日の表に戻る",
        [await title(page), await focused(page)],
        ["2026年12月", "2026-12-28"],
      );
      await page.getByText("外側", { exact: true }).click();
      await soon("外側のクリックで閉じる", () => calendar(page).count(), 0);
      await open(page, "値を持つ");
      await page.locator('[data-part="trigger"][aria-expanded="true"]').click();
      await soon("もう一度押しても閉じる", () => calendar(page).count(), 0);
      await open(page, "値を持つ");
      await trigger(page, "期間").click();
      await soon(
        "ほかのカレンダーを開くと、前のものは閉じる",
        async () => [
          await calendar(page).count(),
          await calendar(page).evaluateAll((all) =>
            all.map((e) => e.closest('[data-part="root"]')?.querySelector("label").innerText),
          ),
        ],
        [1, ["期間"]],
      );
    },
    tokyo,
  );

  await group(
    "期間",
    "Values",
    async (page) => {
      const values = () =>
        Promise.all(["期間 開始日", "期間 終了日"].map((name) => input(page, name).inputValue()));
      const band = () =>
        calendar(page)
          .locator("[data-in-range]")
          .evaluateAll((all) => all.map((e) => e.innerText).join());
      await open(page, "期間");
      await day(page, "2026-12-10").click();
      await day(page, "2026-12-15").hover();
      await soon(
        "途中は開始日だけ。重ねた日まで帯が付く",
        async () => [await values(), await calendar(page).count(), await band()],
        [["2026/12/10", ""], 1, "10,11,12,13,14,15"],
      );
      same("選択の途中の期間", await page.locator('[data-part="positioner"]').innerHTML());
      await part(page, "view-control").hover();
      await soon("表から離れると、帯が消える", band, "");
      await day(page, "2026-12-20").click();
      await soon(
        "2 日目を選択すると閉じる",
        async () => [await values(), await calendar(page).count(), await focused(page)],
        [["2026/12/10", "2026/12/20"], 0, "trigger"],
      );
      await open(page, "期間");
      equal(
        "端の名前",
        await Promise.all(
          ["2026-12-10", "2026-12-20"].map(
            async (value) => (await day(page, value).getAttribute("aria-label")).split("、")[1],
          ),
        ),
        ["開始日", "終了日"],
      );
      await press(page, "ArrowDown", "Enter", "ArrowRight", "ArrowRight", "Enter");
      await soon(
        "キーボードで選び直す",
        async () => [await values(), await calendar(page).count()],
        [["2026/12/17", "2026/12/20"], 0],
      );
      await enter(page, "期間 開始日", "2027/1/10");
      await soon(
        "前後が逆でも入れ替えず、エラーにする",
        async () => [
          await values(),
          await input(page, "期間 終了日").evaluate((e) => e.validationMessage),
        ],
        [["2027/01/10", "2026/12/20"], "終了日には、開始日以降の日付を入力してください。"],
      );
      await enter(page, "期間 終了日", "2027/1/20");
      await soon(
        "直すとエラーがなくなる",
        () => input(page, "期間 終了日").evaluate((e) => e.validationMessage),
        "",
      );
      await open(page, "期間");
      await day(page, "2027-01-05").click();
      await press(page, "Escape");
      await enter(page, "期間 開始日", "");
      await soon("途中で閉じてから空にする", values, ["", ""]);
      await open(page, "期間");
      await cells(page).and(page.locator(":not([data-disabled])")).nth(3).click();
      await settle(page);
      equal("そのあとも、1 日目では閉じない", await calendar(page).count(), 1);
      await cells(page).and(page.locator(":not([data-disabled])")).nth(6).click();
      await soon(
        "2 日目で閉じる",
        async () => [(await values()).every(Boolean), await calendar(page).count()],
        [true, 0],
      );
    },
    tokyo,
  );

  await group(
    "選択できる範囲",
    "Values",
    async (page) => {
      await enter(page, "範囲", "2026/11/14");
      await soon(
        "範囲の外の日付は元の値に戻る",
        () => input(page, "範囲").inputValue(),
        "2026/12/28",
      );
      await enter(page, "範囲", "2026/11/15");
      await soon("範囲の端は入力できる", () => input(page, "範囲").inputValue(), "2026/11/15");
      await open(page, "範囲");
      equal(
        "範囲より前の月には移れない",
        [
          await part(page, "prev-trigger").isDisabled(),
          await part(page, "next-trigger").isDisabled(),
        ],
        [true, false],
      );
      same("範囲のある表", await page.locator('[data-part="positioner"]').innerHTML());
      await day(page, "2026-11-14").click({ force: true });
      await press(page, "ArrowLeft", "Enter");
      equal(
        "範囲の外の日は選択できない",
        [await calendar(page).count(), await input(page, "範囲").inputValue()],
        [1, "2026/11/15"],
      );
      await part(page, "view-trigger").click();
      await soon(
        "範囲にある月だけを選択できる",
        () => cells(page).and(page.locator(":not([data-disabled])")).allInnerTexts(),
        ["11月", "12月"],
      );
      await press(page, "Escape");
      equal(
        "最初から範囲の外にある値は変えない",
        await input(page, "範囲の外").inputValue(),
        "2026/09/30",
      );
      await open(page, "範囲の外");
      equal("その月を開く", await title(page), "2026年9月");
      await press(page, "Escape");
      await trigger(page, "変更できない").click();
      await settle(page);
      equal("読み取り専用では開かない", await calendar(page).count(), 0);
    },
    tokyo,
  );

  await group(
    "渡した処理と属性",
    "Handlers",
    async (page) => {
      const log = () => text(page, "log");
      const clear = () => button(page, "記録を消す").click();
      const field = input(page, "処理を渡す");
      await button(page, "ref を読む").click();
      await soon("閉じている間の ref", log, "root,input,trigger,なし");
      await clear();
      await field.focus();
      await page.keyboard.press("F2");
      await field.fill("2026/12/2");
      await field.blur();
      await soon("入力欄の処理を呼ぶ", log, "キー,入力 2026/12/2,離れる");
      await clear();
      const opener = page.getByRole("button", { name: "開く", exact: true });
      await opener.click();
      await calendar(page).locator("[data-focus]:focus").waitFor();
      await page.keyboard.press("F2");
      await soon("ボタンとカレンダーの処理を呼び、枠にも届く", log, "開く,枠,中のキー");
      equal(
        "カレンダーに渡した属性",
        await page
          .getByTestId("中身")
          .evaluate((e) => [e.className, e.dataset.scope, e.dataset.part]),
        ["calendar", "date-picker", "content"],
      );
      equal("ボタンに渡した属性", await opener.getAttribute("title"), "カレンダー");
      await button(page, "ref を読む").evaluate((e) => e.click());
      await soon("開いている間の ref", log, "root,input,trigger,content");
      await button(page, "外す").evaluate((e) => e.click());
      await soon(
        "開いたまま外しても残らない",
        async () => [
          await calendar(page).count(),
          await page.evaluate(() => [
            document.body.style.pointerEvents,
            document.querySelectorAll("[data-inert], [inert]").length,
          ]),
        ],
        [0, ["", 0]],
      );

      await button(page, "断るボタン").click();
      await settle(page);
      equal("onClick で preventDefault すると開かない", await calendar(page).count(), 0);
      await input(page, "開かない").focus();
      await page.keyboard.press("Enter");
      equal(
        "onKeyDown で preventDefault しても、例外にならない",
        await isFocused(input(page, "開かない")),
        true,
      );

      await clear();
      // Zag.js が付ける名前が、中の文字より優先される
      const replaced = button(page, "カレンダーを開く");
      equal(
        "差し替えたボタン",
        await replaced.evaluate((e) => [e.innerText, e.dataset.scope, e.dataset.part, e.type]),
        ["選択", "button", "root", "button"],
      );
      await replaced.click();
      await soon(
        "差し替えたボタンでも開き、処理も呼ぶ",
        async () => [
          await calendar(page)
            .innerText()
            .then((value) => value.replace(/\s+/g, " ")),
          await log(),
        ],
        ["自由な中身 中のボタン", "差し替えたボタン"],
      );
      await button(page, "中のボタン").focus();
      await page.keyboard.press("Escape");
      await soon(
        "差し替えたボタンに戻る",
        async () => [await calendar(page).count(), await focusedName(page)],
        [0, "カレンダーを開く"],
      );
    },
    tokyo,
  );

  await group(
    "フォーム",
    "Form",
    async (page) => {
      const sent = () => text(page, "sent");
      const issued = page.getByRole("textbox", { name: /^発行日/ });
      await button(page, "送信").click();
      await soon("送信する値", sent, "issued=2026-12-01&period=&period=&outside=");
      await issued.fill("12/28");
      await issued.press("Enter");
      await settle(page);
      equal(
        "1 回目の Enter は確定だけ",
        [await issued.inputValue(), await sent()],
        ["2026/12/28", "issued=2026-12-01&period=&period=&outside="],
      );
      await issued.press("Enter");
      await soon("2 回目の Enter で送信", sent, "issued=2026-12-28&period=&period=&outside=");
      await enter(page, "集計期間 終了日", "2026/12/31");
      await enter(page, "フォームの外", "2026/12/24");
      await button(page, "送信").click();
      await soon(
        "終了日だけの期間と、form で指定した欄",
        sent,
        "issued=2026-12-28&period=&period=2026-12-31&outside=2026-12-24",
      );
      await input(page, "集計期間 開始日").fill("2026/12/");
      await button(page, "リセット").click();
      await soon(
        "リセットで最初の値に戻る",
        () => page.getByRole("textbox").evaluateAll((all) => all.map((e) => e.value)),
        ["2026/12/01", "", "", ""],
      );
      await button(page, "送信").click();
      await soon("リセット後の送信", sent, "issued=2026-12-01&period=&period=&outside=");
      await issued.fill("");
      await button(page, "送信").click();
      equal(
        "必須の欄が空なら送信しない",
        [await sent(), await issued.evaluate((e) => e.validity.valueMissing)],
        ["issued=2026-12-01&period=&period=&outside=", true],
      );
    },
    tokyo,
  );

  await group(
    "Dialog の中",
    "InDialog",
    async (page) => {
      await button(page, "日付の変更").click();
      await openDialogs(page).waitFor();
      await open(page, "変更後の日付");
      await settle(page, 300);
      const front = () =>
        calendar(page).evaluate((e) => {
          const { x, y, width, height } = e.getBoundingClientRect();
          return [
            [x + 5, y + 5],
            [x + width - 5, y + height - 5],
          ].every(([a, b]) => e.contains(document.elementFromPoint(a, b)));
        });
      equal("カレンダー全体が Dialog の手前に出る", await front(), true);
      await press(page, "Escape");
      await soon(
        "Esc でカレンダーだけが閉じる",
        async () => [
          await calendar(page).count(),
          await openDialogs(page).count(),
          await focused(page),
        ],
        [0, 1, "trigger"],
      );
      await open(page, "変更後の日付");
      await page.mouse.click(5, 5);
      await soon(
        "背面のクリックでカレンダーだけが閉じる",
        async () => [await calendar(page).count(), await openDialogs(page).count()],
        [0, 1],
      );
      await open(page, "変更後の日付");
      await settle(page, 300);
      const box = await day(page, "2026-12-10").boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await soon(
        "選択しても Dialog は閉じない",
        async () => [
          await input(page, "変更後の日付").inputValue(),
          await calendar(page).count(),
          await openDialogs(page).count(),
        ],
        ["2026/12/10", 0, 1],
      );
      await press(page, "Escape");
      await soon(
        "もう一度 Esc で Dialog が閉じる",
        async () => [await openDialogs(page).count(), await focusedName(page)],
        [0, "日付の変更"],
      );
    },
    tokyo,
  );

  // 日付が変わる前後の時刻
  for (const [timezoneId, now, today] of [
    ["Asia/Tokyo", "2026-12-28T15:30:00Z", "2026-12-29"], // 日本の 0:30。UTC では前の日
    ["America/Los_Angeles", "2026-12-29T03:00:00Z", "2026-12-28"],
  ])
    await group(
      `今日（${timezoneId}）`,
      "Values",
      async (page) => {
        await open(page, "任せる");
        equal(
          "今日の印とフォーカス",
          [
            await calendar(page)
              .locator("[data-today]")
              .evaluateAll((all) => all.map((e) => e.dataset.value)),
            await focused(page),
          ],
          [[today], today],
        );
        await day(page, today).click();
        await soon("選択した日がずれない", () => text(page, "log"), today);
      },
      { timezoneId, now },
    );

  await group(
    "英語の環境",
    "Values",
    async (page) => {
      await open(page, "値を持つ");
      equal(
        "表示は変わらない",
        [await title(page), await calendar(page).locator("th").allInnerTexts()],
        ["2026年12月", [..."日月火水木金土"]],
      );
    },
    { ...tokyo, locale: "en-US" },
  );

  await group(
    "サーバーの HTML から",
    "Display",
    async (page) => {
      await start(page);
      await enter(page, "空", "2026/12/5");
      await soon("入力できる", () => input(page, "空").inputValue(), "2026/12/05");
      await open(page, "空");
      await press(page, "ArrowRight", "Enter");
      await soon(
        "カレンダーで選択できる",
        async () => [await input(page, "空").inputValue(), await calendar(page).count()],
        ["2026/12/06", 0],
      );
    },
    { ...tokyo, server: true },
  );
}
