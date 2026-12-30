// DatePicker の入力・カレンダー・フォームを、確認画面で確かめる。
//   pnpm check:date            3 つのブラウザを同時に動かす
//   pnpm check:date chromium   1 つだけ動かす
import { check, pressComposingEnter, settle } from "./lib/check.mjs";

const now = "2026-12-29T03:00:00Z"; // 日本では 12/29 の昼
const tokyo = { now, timezoneId: "Asia/Tokyo" };

await check("#date-picker", async ({ group, same }) => {
  const input = (page, name) => page.getByRole("textbox", { name, exact: true });
  const trigger = (page, name) =>
    page.getByRole("button", { name: `${name} カレンダーを開く`, exact: true });
  const calendar = (page) => page.locator('[data-scope="date-picker"][data-part="content"]');
  /** カレンダーが消えるまで待つ。閉じた次のフレームで消えるので、負荷が高いと settle だけでは早すぎる */
  const closed = (page) => calendar(page).waitFor({ state: "detached" });
  const title = (page) => calendar(page).locator('[data-part="view-trigger"]').innerText();
  const day = (page, value) =>
    calendar(page).locator(
      `[data-part="table-cell-trigger"][data-value="${value}"]:not([data-outside-range])`,
    );
  /** WebKit は日付と曜日の間に空白を入れる */
  const name = async (locator) => (await locator.getAttribute("aria-label")).replace(" ", "");
  const focused = (page) =>
    page.evaluate(
      () => document.activeElement?.dataset.value ?? document.activeElement?.dataset.part,
    );
  const open = async (page, name) => {
    await trigger(page, name).click();
    await calendar(page).locator("[data-focus]:focus").waitFor();
    // Zag.js は、外側のクリックの監視を setTimeout で登録する。Firefox では、フォーカスが移ったあとになることがあり、
    // その前に押すと閉じない。あとから予約したタイマーを待てば、登録は済んでいる
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
  };
  /** 欄に入力して離れる */
  const enter = async (page, name, text) => {
    await input(page, name).fill(text);
    await input(page, name).blur();
    return input(page, name).inputValue();
  };

  await group(
    "入力",
    async (page) => {
      for (const [text, expected] of [
        ["2026/11/05", "2026/11/05"],
        ["2026-11-06", "2026/11/06"],
        ["20261107", "2026/11/07"],
        ["2026/1/8", "2026/01/08"],
        ["2026年11月9日", "2026/11/09"],
        ["２０２６／１１／１０", "2026/11/10"],
        ["２０２６ー１１ー１１", "2026/11/11"],
        ["２０２６１１１２", "2026/11/12"],
        [" 2026/11/13 ", "2026/11/13"],
        ["12/28", "2026/12/28"],
        ["１／５", "2026/01/05"],
        ["2028/2/29", "2028/02/29"],
      ])
        same(`「${text}」を入力`, await enter(page, "支払期限", text), expected);
      for (const text of [
        "あした",
        "2026/13/01",
        "2026/02/29",
        "2026/2/30",
        "26/12/28",
        "20261",
        "1228",
        "2026/12",
        "20266/12/28",
        "0026/12/28",
        "0/0",
        "/",
      ])
        same(`「${text}」は元の値に戻る`, await enter(page, "支払期限", text), "2028/02/29");
      same("すべて消すと空になる", await enter(page, "支払期限", ""), "");
      same("空の欄に解釈できない文字", await enter(page, "支払期限", "あした"), "");

      const value = page.getByTestId("controlled");
      const field = input(page, "請求日");
      await field.focus();
      await page.keyboard.press("End");
      await page.keyboard.press("Backspace");
      same(
        "入力の途中は値を変えない",
        [await field.inputValue(), await value.innerText()],
        ["2026/12/2", '["2026-12-28"]'],
      );
      await page.keyboard.type("5");
      await page.keyboard.press("Enter");
      same(
        "Enter で確定",
        [await field.inputValue(), await value.innerText()],
        ["2026/12/25", '["2026-12-25"]'],
      );
      await page.keyboard.type("9");
      await pressComposingEnter(field);
      same(
        "Safari で変換を確定しても、入力の途中の文字を残す",
        await field.inputValue(),
        "2026/12/259",
      );
      await page.keyboard.press("Enter");
      same("Enter でも、解釈できない文字は元の値に戻る", await field.inputValue(), "2026/12/25");
      await field.fill("");
      same("文字をすべて消すと、欄を離れる前に解除", await value.innerText(), "[]");

      await page.locator("#date-picker label", { hasText: /^請求日$/ }).click();
      same(
        "ラベルを押すと入力欄に移る",
        await field.evaluate((e) => e === document.activeElement),
        true,
      );
      same("ラベルではカレンダーを開かない", await calendar(page).count(), 0);
    },
    tokyo,
  );

  await group(
    "カレンダー",
    async (page) => {
      const field = input(page, "請求日");
      await open(page, "請求日");
      same(
        "選択中の日にフォーカスが移る",
        [await title(page), await focused(page)],
        ["2026年12月", "2026-12-28"],
      );
      same("日曜始まり", await calendar(page).locator("th").allInnerTexts(), [..."日月火水木金土"]);
      same(
        "今日の印",
        await calendar(page)
          .locator("[data-today]")
          .evaluateAll((a) => a.map((e) => e.dataset.value)),
        ["2026-12-29"],
      );
      same(
        "読み上げの名前",
        [
          await name(day(page, "2026-12-28")),
          await name(day(page, "2026-12-29")),
          await calendar(page).getAttribute("aria-label"),
          await calendar(page).getByRole("grid").getAttribute("aria-label"),
          ...(await calendar(page)
            .getByRole("button")
            .evaluateAll((a) =>
              a
                .filter((e) => e.localName === "button")
                .map(
                  (e) =>
                    e.getAttribute("aria-label") ??
                    `${e.innerText} ${e.getAttribute("aria-description")}`,
                ),
            )),
        ],
        [
          "2026年12月28日月曜日、選択中",
          "2026年12月29日火曜日、今日",
          "カレンダー",
          "2026年12月",
          "前の月",
          "2026年12月 月を選択",
          "次の月",
        ],
      );
      for (const [key, expected] of [
        ["ArrowRight", "2026-12-29"],
        ["ArrowUp", "2026-12-22"],
        ["PageDown", "2027-01-22"],
        ["Home", "2027-01-01"],
        ["End", "2027-01-31"],
        ["PageUp", "2026-12-31"],
        ["Shift+PageUp", "2025-12-31"],
      ]) {
        await page.keyboard.press(key);
        await settle(page);
        same(`${key}`, await focused(page), expected);
      }
      await page.keyboard.press("Enter");
      await settle(page);
      await closed(page);
      same(
        "Enter で選択して閉じる",
        [await field.inputValue(), await calendar(page).count(), await focused(page)],
        ["2025/12/31", 0, "trigger"],
      );

      await open(page, "請求日");
      await calendar(page).locator('[data-part="view-trigger"]').click();
      await settle(page);
      same(
        "月の表",
        [
          await title(page),
          (await calendar(page).locator('[data-part="table-cell-trigger"]').allInnerTexts()).join(),
        ],
        ["2025年", "1月,2月,3月,4月,5月,6月,7月,8月,9月,10月,11月,12月"],
      );
      await calendar(page).locator('[data-part="view-trigger"]').click();
      await settle(page);
      same(
        "年の表",
        [
          await title(page),
          (await calendar(page).locator('[data-part="table-cell-trigger"]').allInnerTexts()).join(),
        ],
        ["2020年〜2029年", "2020年,2021年,2022年,2023年,2024年,2025年,2026年,2027年,2028年,2029年"],
      );
      await calendar(page).getByText("2028年", { exact: true }).click();
      await calendar(page).getByText("2月", { exact: true }).click();
      same("月を選択すると日の表に戻る", await title(page), "2028年2月");
      await day(page, "2028-02-29").click();
      await settle(page);
      same(
        "日を選択",
        [await field.inputValue(), await page.getByTestId("controlled").innerText()],
        ["2028/02/29", '["2028-02-29"]'],
      );

      await open(page, "請求日");
      await page.keyboard.press("Escape");
      await settle(page);
      await closed(page);
      same(
        "Esc で閉じて、ボタンに戻る",
        [await calendar(page).count(), await focused(page), await field.inputValue()],
        [0, "trigger", "2028/02/29"],
      );
      await open(page, "請求日");
      await page.mouse.click(5, 400);
      await settle(page);
      await closed(page);
      same("外側のクリックで閉じる", await calendar(page).count(), 0);

      await field.fill("2026/11/05");
      await trigger(page, "請求日").click();
      await calendar(page).locator("[data-focus]:focus").waitFor();
      same(
        "入力してすぐ開くと、入力した日を表示する",
        [await title(page), await focused(page)],
        ["2026年11月", "2026-11-05"],
      );
    },
    tokyo,
  );

  await group(
    "期間",
    async (page) => {
      const start = input(page, "対象期間 開始日");
      const end = input(page, "対象期間 終了日");
      const values = async () => [await start.inputValue(), await end.inputValue()];
      await open(page, "対象期間");
      await day(page, "2026-12-10").click();
      await day(page, "2026-12-15").hover();
      await settle(page);
      const band = () =>
        calendar(page)
          .locator("td:has([data-in-range])")
          .evaluateAll((a) => a.map((e) => e.innerText).join());
      same(
        "途中は開始日だけ",
        [await values(), await calendar(page).count(), await band()],
        [["2026/12/10", ""], 1, "10,11,12,13,14,15"],
      );
      await day(page, "2026-12-20").click();
      await settle(page);
      await closed(page);
      same(
        "2 日目を選択すると閉じる",
        [await values(), await calendar(page).count()],
        [["2026/12/10", "2026/12/20"], 0],
      );

      await open(page, "対象期間");
      await day(page, "2026-12-25").click();
      await day(page, "2026-12-05").click();
      await settle(page);
      same("カレンダーで前の日を選ぶと、早い方が開始日になる", await values(), [
        "2026/12/05",
        "2026/12/25",
      ]);

      await enter(page, "対象期間 開始日", "2027/1/10");
      same("開始日を終了日より後にしても、入れ替えない", await values(), [
        "2027/01/10",
        "2026/12/25",
      ]);
      same(
        "前後が逆のときは、ブラウザの検証でエラーになる",
        await end.evaluate((e) => e.validity.customError),
        true,
      );
      await enter(page, "対象期間 終了日", "2027/1/20");
      same(
        "終了日を直すとエラーがなくなる",
        [await values(), await end.evaluate((e) => e.validity.valid)],
        [["2027/01/10", "2027/01/20"], true],
      );

      await start.fill("");
      await start.blur();
      await settle(page);
      same("開始日を消しても、終了日は残る", await values(), ["", "2027/01/20"]);
      await open(page, "対象期間");
      await day(page, "2027-01-05").click();
      await settle(page);
      await closed(page);
      same(
        "終了日だけのとき、カレンダーで開始日を選択できる",
        [await values(), await calendar(page).count()],
        [["2027/01/05", "2027/01/20"], 0],
      );

      // 途中で閉じてから空にする
      await start.fill("");
      await end.fill("");
      await end.blur();
      await open(page, "対象期間");
      await calendar(page)
        .locator('[data-part="table-cell-trigger"]:not([data-disabled])')
        .first()
        .click();
      await page.keyboard.press("Escape");
      await settle(page);
      await start.fill("");
      await start.blur();
      await open(page, "対象期間");
      const cells = calendar(page).locator('[data-part="table-cell-trigger"]:not([data-disabled])');
      await cells.nth(3).click();
      same("途中で閉じて空にしたあとも、1 日目では閉じない", await calendar(page).count(), 1);
      await cells.nth(6).click();
      await settle(page);
      await closed(page);
      same(
        "2 日目で閉じる",
        [(await values()).every(Boolean), await calendar(page).count()],
        [true, 0],
      );

      await enter(page, "対象期間 開始日", "2026/12/10");
      await enter(page, "対象期間 終了日", "2026/12/10");
      same(
        "同じ日の期間",
        [await values(), await end.evaluate((e) => e.validity.valid)],
        [["2026/12/10", "2026/12/10"], true],
      );
    },
    tokyo,
  );

  await group(
    "選択できる範囲",
    async (page) => {
      same("範囲の外の日付は元の値に戻る", await enter(page, "納品日", "2026/11/14"), "2026/12/28");
      same("範囲の端は入力できる", await enter(page, "納品日", "2026/11/15"), "2026/11/15");
      await open(page, "納品日");
      same(
        "範囲より前の月には移れない",
        await calendar(page).getByRole("button", { name: "前の月" }).isDisabled(),
        true,
      );
      await day(page, "2026-11-14").click({ force: true });
      await settle(page);
      same(
        "範囲の外の日は選択できない",
        [await input(page, "納品日").inputValue(), await name(day(page, "2026-11-14"))],
        ["2026/11/15", "2026年11月14日土曜日、選択不可"],
      );
      await calendar(page).locator('[data-part="view-trigger"]').click();
      await settle(page);
      same(
        "範囲にある月だけを選択できる",
        await calendar(page)
          .locator('[data-part="table-cell-trigger"]:not([data-disabled])')
          .allInnerTexts(),
        ["11月", "12月"],
      );
      await page.keyboard.press("Escape");
      same(
        "最初から範囲の外にある値は変えない",
        await input(page, "旧契約の納品日").inputValue(),
        "2026/09/30",
      );
      await open(page, "旧契約の納品日");
      same("その月を表示する", await title(page), "2026年9月");
    },
    tokyo,
  );

  await group(
    "無効・読み取り専用・エラー",
    async (page) => {
      same(
        "無効",
        [await input(page, "無効").isDisabled(), await trigger(page, "無効").isDisabled()],
        [true, true],
      );
      const readOnly = input(page, "読み取り専用 開始日");
      await readOnly.focus();
      await page.keyboard.type("1");
      same("読み取り専用は変わらない", await readOnly.inputValue(), "2026/12/08");
      await trigger(page, "読み取り専用").click();
      await settle(page);
      same("読み取り専用ではカレンダーを開かない", await calendar(page).count(), 0);
      same(
        "Field の説明・必須・エラーが渡る",
        await page
          .locator('#date-picker input[aria-invalid="true"]')
          .evaluate((e) => [
            document.getElementById(e.getAttribute("aria-describedby")).innerText,
            e.required,
            e.closest('[data-part="control"]').hasAttribute("data-invalid"),
          ]),
        ["検収日を入力してください。", true, true],
      );
    },
    tokyo,
  );

  await group(
    "フォーム",
    async (page) => {
      const form = page.getByTestId("date-form");
      const result = async () => decodeURIComponent(await form.locator("output").innerText());
      const issued = form.getByRole("textbox", { name: /発行日/ });
      await form.getByRole("button", { name: "送信" }).click();
      same("送信する値", await result(), "issued=2026-12-01&period=&period=");
      await issued.fill("12/28");
      await form.getByRole("button", { name: "送信" }).click();
      same("入力してすぐ送信", await result(), "issued=2026-12-28&period=&period=");
      await issued.fill("12/29");
      await issued.press("Enter");
      same(
        "1 回目の Enter は確定だけ",
        [await issued.inputValue(), await result()],
        ["2026/12/29", "issued=2026-12-28&period=&period="],
      );
      await issued.press("Enter");
      same("2 回目の Enter で送信", await result(), "issued=2026-12-29&period=&period=");
      await form.getByRole("textbox", { name: "集計期間 終了日" }).fill("2026/12/31");
      await form.getByRole("button", { name: "送信" }).click();
      same("終了日だけの期間", await result(), "issued=2026-12-29&period=&period=2026-12-31");
      await form.getByRole("button", { name: "リセット" }).click();
      await settle(page);
      same(
        "リセットで最初の値に戻る",
        await form.getByRole("textbox").evaluateAll((a) => a.map((e) => e.value)),
        ["2026/12/01", "", ""],
      );
      await form.getByRole("button", { name: "送信" }).click();
      same("リセット後の送信", await result(), "issued=2026-12-01&period=&period=");
      await issued.fill("");
      await form.getByRole("button", { name: "送信" }).click();
      same(
        "必須の欄が空なら送信しない",
        [await result(), await issued.evaluate((e) => e.validity.valueMissing)],
        ["issued=2026-12-01&period=&period=", true],
      );
      await issued.fill("2026/12/3");
      await issued.blur();
      await form.getByRole("textbox", { name: "集計期間 開始日" }).fill("2026/12/20");
      await form.getByRole("textbox", { name: "集計期間 終了日" }).fill("2026/12/10");
      await form.getByRole("button", { name: "送信" }).click();
      same("前後が逆の期間は送信しない", await result(), "issued=2026-12-01&period=&period=");
    },
    tokyo,
  );

  await group(
    "Dialog の中",
    async (page) => {
      await page.getByRole("button", { name: "日付の変更" }).click();
      const dialog = page.getByRole("dialog", { name: "日付の変更" });
      await dialog.waitFor();
      const front = () =>
        calendar(page).evaluate((e) => {
          const { x, y, width, height } = e.getBoundingClientRect();
          return [
            [x + 5, y + 5],
            [x + width - 5, y + height - 5],
          ].every(([a, b]) => e.contains(document.elementFromPoint(a, b)));
        });
      await open(page, "変更後の日付");
      same("カレンダー全体が Dialog の手前に出る", await front(), true);
      await page.keyboard.press("Escape");
      await settle(page);
      await closed(page);
      same(
        "Esc でカレンダーだけが閉じる",
        [await calendar(page).count(), await dialog.isVisible()],
        [0, true],
      );
      await open(page, "変更後の日付");
      await page.mouse.click(5, 5);
      await settle(page);
      await closed(page);
      same(
        "背面のクリックでカレンダーだけが閉じる",
        [await calendar(page).count(), await dialog.isVisible()],
        [0, true],
      );
      await open(page, "変更後の日付");
      // Firefox では、locator.click() が背面のページをスクロールさせ、位置がずれる。座標で押す
      await settle(page, 300);
      const cell = await day(page, "2026-12-10").boundingBox();
      await page.mouse.click(cell.x + cell.width / 2, cell.y + cell.height / 2);
      await settle(page);
      same(
        "選択しても Dialog は閉じない",
        [await input(page, "変更後の日付").inputValue(), await dialog.isVisible()],
        ["2026/12/10", true],
      );
      await input(page, "変更後の日付").focus();
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
    },
    tokyo,
  );

  /* 日付が変わる前後の時刻で、端末のタイムゾーンでの今日になることと、選択した日がずれないこと */
  for (const [timezoneId, time, today] of [
    ["Asia/Tokyo", "2026-12-28T15:30:00Z", "2026-12-29"], // 日本の 0:30。UTC では前の日
    ["America/Los_Angeles", "2026-12-29T03:00:00Z", "2026-12-28"],
    ["Pacific/Kiritimati", "2026-12-28T11:00:00Z", "2026-12-29"], // UTC+14
    ["Pacific/Pago_Pago", "2026-12-29T10:00:00Z", "2026-12-28"], // UTC-11
    ["America/Santiago", "2026-09-06T12:00:00Z", "2026-09-06"], // 夏時間の開始で 0:00 がない日
  ])
    await group(
      timezoneId,
      async (page) => {
        await open(page, "支払期限");
        const slash = today.replaceAll("-", "/");
        same(
          "今日",
          [
            await calendar(page).locator("[data-today]").getAttribute("data-value"),
            await focused(page),
          ],
          [today, today],
        );
        same("曜日の並び", await calendar(page).locator("th").allInnerTexts(), [
          ..."日月火水木金土",
        ]);
        const column = await day(page, today).evaluate((e) => e.closest("td").cellIndex);
        same("曜日の位置", column, new Date(`${today}T00:00:00Z`).getUTCDay());
        const [year, month, date] = today.split("-").map(Number);
        const label = await name(day(page, today));
        same(
          "読み上げの日付",
          label.startsWith(`${year}年${month}月${date}日${"日月火水木金土"[column]}曜日`),
          true,
        );
        await day(page, today).click();
        await settle(page);
        same("選択した日", await input(page, "支払期限").inputValue(), slash);
        same("年を省いた入力", await enter(page, "支払期限", "3/1"), "2026/03/01");
        const form = page.getByTestId("date-form");
        await form.getByRole("textbox", { name: /発行日/ }).fill(slash);
        await form.getByRole("button", { name: "送信" }).click();
        same(
          "送信する値",
          await form.locator("output").innerText(),
          `issued=${today}&period=&period=`,
        );
      },
      { timezoneId, now: time },
    );

  await group(
    "英語の環境",
    async (page) => {
      await open(page, "請求日");
      same(
        "表示は変わらない",
        [await input(page, "請求日").inputValue(), await title(page)],
        ["2026/12/28", "2026年12月"],
      );
    },
    { ...tokyo, locale: "en-US" },
  );
});
