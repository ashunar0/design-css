// RadioGroup・Switch・Combobox の操作を、確認画面で確かめる。
//   pnpm check:forms            3 つのブラウザを同時に動かす
//   pnpm check:forms chromium   1 つだけ動かす
import { check, pressComposingEnter, settle } from "./lib/check.mjs";

await check("#combobox", async ({ engine, group, same }) => {
  const box = (page, name) => page.getByRole("combobox", { name, exact: true });
  const list = (page) => page.locator('[data-scope="combobox"][data-part="content"]:not([hidden])');
  const items = (page) => list(page).locator('[data-part="item"]').allInnerTexts();
  const highlighted = (page) =>
    list(page).locator("[data-highlighted][data-part=item]").allInnerTexts();
  const focusedName = (page) =>
    page.evaluate(() => {
      const element = document.activeElement;
      return element?.labels?.[0]?.innerText.trim() ?? element?.innerText?.trim();
    });

  /* ---- RadioGroup ---- */
  await group("RadioGroup の操作", async (page) => {
    const root = page.getByRole("radiogroup", { name: "支払い方法", exact: true }).first();
    const checked = () => root.locator(":checked").evaluateAll((all) => all.map((e) => e.value));
    await root.getByRole("radio", { name: "銀行振込" }).focus();
    await page.keyboard.press("ArrowDown");
    same("↓ で次を選択", await checked(), ["card"]);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    // WebKit は端で止まる。ブラウザの標準の動作に任せている
    same("先頭で ↑ を押したとき", await checked(), [engine === "webkit" ? "transfer" : "invoice"]);
    await root.getByText("クレジットカード").click();
    same("ラベルのクリックで選択", await checked(), ["card"]);

    const plans = page.getByRole("radiogroup", { name: "請求の間隔" });
    await plans.getByRole("radio").nth(1).check();
    await page.keyboard.press("ArrowDown");
    same(
      "無効な項目を飛ばす",
      await plans.locator(":checked").evaluateAll((a) => a.map((e) => e.value)),
      [engine === "webkit" ? "yearly" : "monthly"],
    );
    const monthly = plans.getByRole("radio", { name: "月払い", exact: true });
    same("補足文は名前に含まれない", await monthly.count(), 1);
    same(
      "補足文が説明になる",
      await monthly.evaluate(
        (e) => document.getElementById(e.getAttribute("aria-describedby")).innerText,
      ),
      "毎月 1 日に請求します。",
    );

    const readOnly = page.getByRole("radiogroup", { name: "readOnly" });
    const kept = () => readOnly.locator(":checked").evaluateAll((all) => all.map((e) => e.value));
    await readOnly.getByText("請求書払い").click();
    same("読み取り専用はクリックで変わらない", await kept(), ["transfer"]);
    await readOnly.getByRole("radio").first().focus();
    await page.keyboard.press("ArrowDown");
    same("読み取り専用は矢印キーで変わらない", await kept(), ["transfer"]);

    const invalid = page.locator(
      '#radio-group [data-scope="field"] [role="radiogroup"][aria-invalid]',
    );
    same(
      "Field の名前・説明・必須が渡る",
      await invalid.evaluate((e) => [
        document.getElementById(e.getAttribute("aria-labelledby")).firstChild.textContent,
        document.getElementById(e.getAttribute("aria-describedby")).innerText,
        e.getAttribute("aria-required"),
        [...e.querySelectorAll("input")].every((input) => input.required && !input.id),
      ]),
      ["支払い方法", "支払い方法を選択してください。", "true", true],
    );
    same(
      "未選択の丸は塗られない",
      await invalid
        .locator("input")
        .first()
        .evaluate(
          (e) =>
            getComputedStyle(e).backgroundColor === getComputedStyle(document.body).backgroundColor,
        ),
      true,
    );
  });

  await group(
    "1 行目の中央にそろう",
    async (page) => {
      const offsets = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '[data-part="item-control"], [data-scope="switch"][data-part="control"], [data-scope="checkbox"][data-part="control"]',
          ),
        ]
          .filter((control) => control.checkVisibility())
          .map((control) => {
            const label = control.parentElement.querySelector(
              '[data-part="label"], [data-part="item-text"]',
            );
            if (!label) return 0;
            const range = document.createRange();
            range.selectNodeContents(label);
            const line = range.getClientRects()[0];
            const a = control.getBoundingClientRect();
            return Math.abs(a.top + a.height / 2 - (line.top + line.height / 2));
          })
          .filter((offset) => offset > 1),
      );
      same("操作する要素と 1 行目の中央の差が 1px 以内", offsets, []);
    },
    { viewport: { width: 390, height: 844 } },
  );

  /* ---- Switch ---- */
  await group("Switch の操作", async (page) => {
    const root = page.locator("#switch");
    const mail = root.getByRole("switch", { name: "メール通知", exact: true });
    same("名前はラベルだけになる", await mail.count(), 1);
    await mail.focus();
    await page.keyboard.press("Space");
    same("Space で切り替わる", await mail.isChecked(), false);
    await root.getByText("メール通知").click();
    same("ラベルのクリックで切り替わる", await mail.isChecked(), true);
    const readOnly = root.locator('[aria-readonly="true"]').first();
    await readOnly.click();
    same("読み取り専用は変わらない", await readOnly.isChecked(), false);
    const invalid = root.locator('[data-scope="field"] [aria-invalid="true"]');
    same(
      "Field のエラー文と補足文が説明になる",
      await invalid.evaluate((e) =>
        e
          .getAttribute("aria-describedby")
          .split(" ")
          .map((id) => document.getElementById(id).innerText),
      ),
      ["管理者は二段階認証を有効にしてください。", "ログイン時に認証コードを入力します。"],
    );
    const inside = await root.locator('[data-part="control"]').evaluateAll((all) =>
      all.every((e) => {
        const style = getComputedStyle(e, "::before");
        return Number.parseFloat(style.height) === Number.parseFloat(style.width);
      }),
    );
    same("つまみが円になる", inside, true);
  });

  /* ---- Combobox ---- */
  await group("Combobox の絞り込みと選択", async (page) => {
    const input = box(page, "所在地（候補が多い場合）");
    await input.click();
    await settle(page);
    same("クリックで全件を表示", (await items(page)).length, 18);
    same(
      "候補の一覧が最前面にある",
      await page.locator(':popover-open[data-scope="combobox"]').count(),
      1,
    );
    await page.keyboard.type("県");
    await settle(page);
    same("名前で絞り込む", (await items(page)).length, 16);
    await input.fill("とうきょう");
    await settle(page);
    same("よみがなで絞り込む", await items(page), ["東京都"]);
    await input.fill("トウキョウ");
    await settle(page);
    same("カタカナでも同じ", await items(page), ["東京都"]);
    same("先頭の候補が操作の対象になる", await highlighted(page), ["東京都"]);
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "Enter で選択して閉じる",
      [await input.inputValue(), await list(page).count()],
      ["東京都", 0],
    );
    same(
      "フォーカスは入力欄に残る",
      await input.evaluate((e) => e === document.activeElement),
      true,
    );
    await page.keyboard.press("ArrowDown");
    await settle(page);
    same(
      "開き直すと全件を表示し、選択中の項目から始まる",
      [(await items(page)).length, await highlighted(page)],
      [18, ["東京都"]],
    );
    await page.keyboard.press("ArrowDown");
    await settle(page);
    same("↓ で次の候補へ移る", await highlighted(page), ["神奈川県"]);
    await page.keyboard.press("Escape");
    await settle(page);
    same(
      "Esc で閉じ、選択は変わらない",
      [await input.inputValue(), await list(page).count()],
      ["東京都", 0],
    );
    await input.fill("該当しない文字");
    await settle(page);
    same("候補がないときの文を表示", await list(page).innerText(), "該当する候補がありません");
    await pressComposingEnter(input);
    same(
      "Safari で変換を確定しても、入力の途中の文字を残す",
      await input.inputValue(),
      "該当しない文字",
    );
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "候補がないときの Enter で元に戻る",
      [await input.inputValue(), await list(page).count()],
      ["東京都", 0],
    );
    await input.fill("該当しない文字");
    await settle(page);
    await page.keyboard.press("Escape");
    await settle(page);
    await page.keyboard.press("Tab");
    await settle(page);
    same("Esc で閉じて欄を離れると元に戻る", await input.inputValue(), "東京都");
    await input.fill("");
    await settle(page);
    await page.mouse.click(5, 880);
    await settle(page);
    same("文字をすべて消すと選択も解除", await input.inputValue(), "");

    const disabledItem = box(page, "所属");
    await disabledItem.click();
    await settle(page);
    await list(page).getByText("人事部").click({ force: true });
    await settle(page);
    same("無効な候補は選択できない", await disabledItem.inputValue(), "営業部");
    await list(page).getByText("経理部").click();
    await settle(page);
    same("クリックで選択", await disabledItem.inputValue(), "経理部");

    const clearable = box(page, "所属（選択解除）");
    const control = clearable.locator("..");
    await control.getByRole("button", { name: "選択を解除" }).click();
    await settle(page);
    same(
      "× で解除",
      [
        await clearable.inputValue(),
        await control.getByRole("button", { name: "選択を解除" }).count(),
      ],
      ["", 0],
    );
    await control.getByRole("button", { name: "候補を表示" }).click();
    await settle(page);
    same("矢印のボタンで開く", (await items(page)).length, 4);
    await control.getByRole("button", { name: "候補を表示" }).click();
    await settle(page);
    same("もう一度押すと閉じる", await list(page).count(), 0);
  });

  await group("Combobox のラベル・状態", async (page) => {
    await page.locator("#combobox").getByText("所属（未選択）").click();
    await settle(page);
    same(
      "ラベルを押すとフォーカスだけが移る",
      [await focusedName(page), await list(page).count()],
      ["所属（未選択）", 0],
    );
    await page.locator("#combobox label").filter({ hasText: "申請先" }).click();
    await settle(page);
    same(
      "Field.Label でも同じ",
      [(await focusedName(page)).startsWith("申請先"), await list(page).count()],
      [true, 0],
    );
    same(
      "Field のエラー文・補足文・必須・エラーが渡る",
      await page.evaluate(() => {
        const e = document.activeElement;
        return [
          ...e
            .getAttribute("aria-describedby")
            .split(" ")
            .map((id) => document.getElementById(id).innerText),
          e.required,
          e.getAttribute("aria-invalid"),
        ];
      }),
      ["申請先を選択してください。", "承認する部署を選択します。", true, "true"],
    );
    const readOnly = box(page, "検索 readOnly");
    await readOnly.click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.type("a");
    await settle(page);
    same(
      "読み取り専用は開かず、変わらない",
      [await list(page).count(), await readOnly.inputValue()],
      [0, "営業部"],
    );
    same(
      "読み取り専用では × を表示しない",
      await readOnly.locator("..").getByRole("button", { name: "選択を解除" }).count(),
      0,
    );
    same("無効な欄", await box(page, "検索 disabled").isDisabled(), true);

    const multiple = box(page, "送付先（複数選択）");
    await multiple.click();
    await settle(page);
    await page.keyboard.type("経理");
    await settle(page);
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "複数選択は開いたまま、入力欄が空になる",
      [await multiple.inputValue(), (await items(page)).length],
      ["", 4],
    );
    same("複数選択の結果", await page.getByText("選択中: ").innerText(), "選択中: 営業部、経理部");
    await page.keyboard.press("Escape");
    const custom = box(page, "件名（候補にない文字も入力可）");
    await custom.fill("臨時の件名");
    await settle(page);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    await settle(page);
    same("候補にない文字を許可すると、文字が残る", await custom.inputValue(), "臨時の件名");
  });

  await group("フォーム", async (page) => {
    const form = page.getByTestId("form");
    const output = () => form.locator("output").innerText();
    const send = async () => {
      await form.getByRole("button", { name: "送信" }).click();
      await settle(page);
    };
    const department = form.getByRole("combobox").nth(0);
    const prefecture = form.getByRole("combobox").nth(1);
    await send();
    same(
      "必須で未選択なら送信されず、フォーカスが移る",
      [await output(), (await focusedName(page)).startsWith("担当部署")],
      ["", true],
    );
    await department.fill("候補にない文字");
    await page.keyboard.press("Escape");
    await settle(page);
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "候補にない文字のまま送信されない",
      [await output(), await department.inputValue()],
      ["", ""],
    );
    await department.fill("けいり");
    await settle(page);
    await page.keyboard.press("Enter");
    await settle(page);
    same("選択の Enter では送信されない", await output(), "");
    await send();
    same("RadioGroup が必須で未選択なら送信されない", await output(), "");
    await form.getByText("請求書払い").click();
    await send();
    same(
      "value が送信される",
      await output(),
      "department=accounting&prefecture=東京都&method=invoice&notify=on",
    );
    await prefecture.fill("北海");
    await settle(page);
    await page.keyboard.press("Enter");
    await form.getByText("メールで通知する").click();
    await settle(page);
    await send();
    same(
      "変更が送信に反映される",
      await output(),
      "department=accounting&prefecture=北海道&method=invoice",
    );
    await form.getByRole("button", { name: "リセット" }).click();
    await settle(page);
    same(
      "リセットで最初の値に戻る",
      [
        await department.inputValue(),
        await prefecture.inputValue(),
        await form.locator("input[type=hidden]").evaluateAll((a) => a.map((e) => e.value)),
        await form.locator('[type="radio"]:checked').count(),
        await form.getByRole("switch").isChecked(),
      ],
      ["", "東京都", ["東京都"], 0, true],
    );
  });

  await group("Dialog の中", async (page) => {
    const dialog = page.locator("dialog[open]");
    const open = page.getByRole("button", { name: "担当者を変更" });
    await open.click();
    const input = dialog.getByRole("combobox");
    await input.click();
    await settle(page);
    await settle(page, 250);
    const last = list(page).locator('[data-part="item"]').nth(6);
    await last.click();
    await settle(page);
    same("Dialog からはみ出した候補も選択できる", await input.inputValue(), "福島県");
    await page.keyboard.press("ArrowDown");
    await settle(page);
    await page.keyboard.press("Escape");
    await settle(page);
    same(
      "1 回目の Esc で一覧だけを閉じる",
      [await list(page).count(), await dialog.count()],
      [0, 1],
    );
    await page.keyboard.press("Escape");
    await settle(page, 300);
    same("2 回目の Esc で Dialog を閉じる", await dialog.count(), 0);
    await open.click();
    await input.click();
    await settle(page);
    await page.mouse.click(5, 5);
    await settle(page, 250);
    same(
      "背面のクリックで一覧だけを閉じる",
      [await list(page).count(), await dialog.count()],
      [0, 1],
    );
    await page.mouse.click(5, 5);
    await settle(page, 300);
    same("もう一度押すと Dialog を閉じる", await dialog.count(), 0);
  });

  await group(
    "表示",
    async (page) => {
      const themed = box(page, "検索（dark）");
      await themed.click();
      await settle(page, 300);
      same(
        "data-theme の範囲の色が一覧に反映される",
        await list(page).evaluate(
          (e) =>
            getComputedStyle(e).backgroundColor ===
            getComputedStyle(e.closest("[data-theme]").querySelector('input[role="combobox"]'))
              .backgroundColor,
        ),
        true,
      );
      const fits = () =>
        list(page).evaluate((e) => {
          const { left, right, top, bottom } = e.getBoundingClientRect();
          return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
        });
      same("画面に収まる", await fits(), true);
      await page.keyboard.press("Escape");
      const many = box(page, "所在地（候補が多い場合）");
      await many.evaluate((e) =>
        scrollTo(0, e.getBoundingClientRect().bottom + scrollY - innerHeight + 10),
      );
      await many.click();
      await settle(page, 300);
      same(
        "画面の下端では上に表示",
        [await list(page).getAttribute("data-side"), await fits()],
        ["top", true],
      );
      const widths = await many.evaluate((e) => [
        e.getBoundingClientRect().width,
        document
          .querySelector('[data-scope="combobox"][data-part="content"]:not([hidden])')
          .getBoundingClientRect().width,
      ]);
      same("一覧の幅が入力欄とそろう", Math.abs(widths[0] - widths[1]) < 1, true);
    },
    { viewport: { width: 390, height: 700 }, query: "design=kohaku&theme=light" },
  );

  await group(
    "右から左の表示・動きを減らす設定",
    async (page) => {
      await page.evaluate(() => (document.documentElement.dir = "rtl"));
      await settle(page);
      // つまみは疑似要素なので位置を直接は取れない。動かす量の向きで確かめる
      const moves = await page
        .locator("#switch input:checked")
        .first()
        .evaluate((e) => getComputedStyle(e, "::before").translate);
      same("つまみが左へ動く", moves, "-16px");
      same(
        "つまみのアニメーションがない",
        await page
          .locator("#switch input")
          .first()
          .evaluate((e) => getComputedStyle(e, "::before").transitionProperty),
        "background-color",
      );
    },
    { reducedMotion: "reduce" },
  );

  await group("リセット", async (page) => {
    const form = page.locator("#form-reset form").first();
    const checked = () =>
      form
        .locator('input:is([type="checkbox"], [type="radio"])')
        .evaluateAll((all) => all.map((e) => e.checked));
    await form.getByLabel("リセット後も同意").check();
    await form.getByLabel("リセット後も通知").check();
    await form.getByLabel("年額の支払い").check();
    await form.getByLabel("送信後の金額").fill("2000");
    await form.getByLabel("描画し直されない金額").fill("2000");
    for (const name of ["送信後のプラン", "送信後のプラン（値を任せる）"]) {
      await form.getByRole("combobox", { name, exact: true }).click();
      await page.getByRole("option", { name: "年額", exact: true }).click();
      await settle(page);
    }
    // Select の表示と、送信される値
    const selects = () =>
      form.evaluate((e) => {
        const data = new FormData(e);
        return [...e.querySelectorAll('[role="combobox"]')]
          .map((trigger) => trigger.innerText)
          .concat(data.get("selected"), data.get("own"));
      });
    await form.getByRole("button", { name: "失敗する保存" }).click();
    await form.getByText("保存できませんでした。").waitFor();
    await settle(page);
    same("form action のあとも、使う側が持つ値の表示を保つ", await checked(), [
      true,
      true,
      false,
      true,
    ]);
    same(
      "form action のあとも、NumberInput に入力した値を残す",
      await form.getByLabel("送信後の金額").inputValue(),
      "2,000",
    );
    same(
      "描画し直されない部分でも残す",
      await form.getByLabel("描画し直されない金額").inputValue(),
      "2,000",
    );
    same("form action のあとも、Select で選択した値を残す", await selects(), [
      "年額",
      "年額",
      "yearly",
      "yearly",
    ]);
    await form.getByRole("button", { name: "値を戻す" }).click();
    await settle(page);
    same("使う側が戻した値は、オフになる", await checked(), [false, false, false, true]);
    same("リセットボタンのあとも、Select の表示と送信される値が同じ", await selects(), [
      "年額",
      "月額",
      "yearly",
      "monthly",
    ]);
    await form.getByLabel("リセット後も同意").check();
    same("戻したあとの 1 回目の操作で変わる", await checked(), [true, false, false, true]);

    const own = page.getByTestId("uncontrolled");
    const values = () => own.evaluate((e) => [...new FormData(e).values()]);
    await own.getByLabel("戻る金額").fill("2000");
    await own.getByLabel("戻る日付").first().fill("2027/1/5");
    await own.getByRole("combobox", { name: "戻るプラン" }).click();
    await settle(page);
    await own.getByRole("combobox", { name: "戻るプラン" }).fill("年額");
    await settle(page);
    await page.keyboard.press("Enter");
    await own.getByLabel("戻る備考").fill("変更");
    await settle(page);
    same("変更した値", await values(), ["2000", "2027-01-05", "yearly", "変更"]);
    await own.getByRole("button", { name: "最初の値に戻す" }).click();
    await settle(page);
    same("最初の値に戻る", await values(), ["1000", "2026-12-28", "monthly", "初期値"]);
  });

  await group("読み上げに渡す内容", async (page) => {
    // エラーの文の入れ物を、エラーが出る前から置いてあるか
    const form = page.locator("#focus-invalid form").first();
    const slots = form.locator('[data-scope="field"][data-part="error-text"]');
    const before = await slots.evaluateAll((all) =>
      all.map((e) => {
        e.dataset.seen = "";
        return [e.getAttribute("aria-live"), e.textContent, e.offsetHeight];
      }),
    );
    same(
      "エラーの文の入れ物を、空で置く",
      [
        before.length > 3,
        before.every(([live, text, height]) => live === "polite" && text === "" && height === 0),
      ],
      [true, true],
    );
    await form.locator('button[type="submit"]').click();
    await settle(page);
    same(
      "同じ入れ物に、エラーの文が入る",
      await slots.evaluateAll(
        (all) => all.length > 3 && all.every((e) => "seen" in e.dataset && e.textContent !== ""),
      ),
      true,
    );
    const descriptions = (group, control) =>
      group.locator(control).evaluateAll((all) => [
        ...new Set(
          all.map((e) =>
            (e.getAttribute("aria-describedby") ?? "")
              .split(" ")
              .filter(Boolean)
              .map((id) => document.getElementById(id)?.textContent)
              .join(),
          ),
        ),
      ]);
    same(
      "RadioGroup の選択肢に、エラーの文を結び付ける",
      await descriptions(
        page.locator('#radio-group [role="radiogroup"][aria-invalid="true"]').last(),
        "input",
      ),
      ["支払い方法を選択してください。"],
    );
    const invalidGroup = page
      .locator('[data-scope="field"][data-invalid] [data-scope="checkbox"][data-part="group"]')
      .first();
    same("Checkbox の選択肢に、エラーの文を結び付ける", await descriptions(invalidGroup, "input"), [
      "控えの送信先を選択してください。",
    ]);
    const date = page
      .locator("#date-picker")
      .getByRole("button", { name: /カレンダー|日付/ })
      .first();
    await date.click();
    await settle(page);
    const calendar = page.locator('[data-scope="date-picker"][data-part="content"]:not([hidden])');
    const live = calendar.locator('[aria-live="polite"]');
    const title = await live.innerText();
    await live.evaluate((e) => {
      e.dataset.seen = "";
    });
    await calendar.locator('[data-part="next-trigger"]').click();
    await settle(page);
    same(
      "カレンダーの月の移動を、同じ要素で伝える",
      [
        title !== (await live.innerText()),
        await live.evaluate((e) => "seen" in e.dataset),
        await calendar.locator('[data-part="view-trigger"]').innerText(),
      ],
      [true, true, await live.innerText()],
    );
  });

  await group("変換中の Esc", async (page) => {
    // Safari の形（isComposing が false で keyCode が 229）
    const composingEscape = async (locator) => {
      await locator.evaluate((e) => {
        const event = new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        });
        Object.defineProperty(event, "keyCode", { value: 229 });
        e.dispatchEvent(event);
      });
      await settle(page);
    };
    await page.getByRole("button", { name: "メモを追加" }).click();
    const memo = page.getByLabel("メモの内容");
    await memo.waitFor();
    await composingEscape(memo);
    same("Dialog を閉じない", await page.locator("dialog[open]").count(), 1);
    await page.keyboard.press("Escape");
    await settle(page);
    same("変換中でなければ閉じる", await page.locator("dialog[open]").count(), 0);
    // スクロールしたときに、別のボタンにマウスが重なると、そちらの Tooltip を表示する
    await page.mouse.move(0, 0);
    const trigger = page
      .getByRole("heading", { name: "Tooltip", exact: true })
      .locator("..")
      .getByRole("button")
      .first();
    await page.keyboard.press("Tab");
    await trigger.focus();
    const tooltip = page.locator('[data-scope="tooltip"][data-part="content"]:popover-open');
    await tooltip.waitFor();
    await composingEscape(trigger);
    same("Tooltip を閉じない", await tooltip.count(), 1);
    await page.keyboard.press("Escape");
    await settle(page);
    same("変換中でなければ、Tooltip も閉じる", await tooltip.count(), 0);
  });

  await group("Combobox の Tab", async (page) => {
    const form = page.locator("#press form");
    const single = form.getByRole("combobox", { name: "権限（検索）" });
    const multiple = form.getByRole("combobox", { name: "権限（複数）" });
    const tags = () => form.locator('[data-scope="tag"][data-part="root"]').allInnerTexts();
    const type = async (input, text) => {
      await input.click();
      await input.pressSequentially(text);
      await settle(page);
    };
    const press = async (key) => {
      await page.keyboard.press(key);
      await settle(page);
    };
    await single.click();
    await press("ArrowDown");
    await press("Tab");
    same(
      "文字を入力していなければ、選択しない",
      [await single.inputValue(), await list(page).count()],
      ["", 0],
    );
    await type(single, "編集");
    await press("Shift+Tab");
    same("Shift+Tab では選択しない", await single.inputValue(), "");
    await type(single, "編集");
    await single.evaluate((e) => {
      const event = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
      Object.defineProperty(event, "keyCode", { value: 229 });
      e.dispatchEvent(event);
    });
    await settle(page);
    same("変換中は選択しない", await single.inputValue(), "編集");
    await press("Tab");
    same(
      "強調表示中の候補を選択し、次の欄に移る",
      [
        await single.inputValue(),
        await list(page).count(),
        await single.evaluate((e) => document.activeElement !== e),
      ],
      ["編集者", 0, true],
    );
    await type(multiple, "閲覧");
    await press("Tab");
    same(
      "複数選択でも選択し、次の欄に移る",
      [
        await tags(),
        await multiple.inputValue(),
        await multiple.evaluate((e) => document.activeElement !== e),
      ],
      [["閲覧者"], "", true],
    );
    await type(multiple, "閲覧");
    await press("Tab");
    same(
      "複数選択で、選択済みの候補は外さない",
      [await tags(), await multiple.inputValue()],
      [["閲覧者"], ""],
    );
    const custom = box(page, "件名（候補にない文字も入力可）");
    const first = await custom
      .click()
      .then(() => settle(page))
      .then(() => items(page))
      .then((all) => all[0]);
    await custom.pressSequentially(first.slice(0, 1));
    await settle(page);
    await press("Tab");
    same(
      "候補にない文字を許可すると、入力した文字のままにする",
      await custom.inputValue(),
      first.slice(0, 1),
    );
  });

  // Firefox は isMobile に対応していない
  if (engine !== "firefox")
    await group(
      "タッチ",
      async (page) => {
        const input = box(page, "所在地（候補が多い場合）");
        await input.tap();
        await settle(page);
        same("タップで開く", (await items(page)).length, 18);
        await input.fill("ちば");
        await settle(page);
        // Playwright の WebKit は、pointerdown を preventDefault した要素（Zag.js の候補の一覧）のタップで click を出さない。
        // 素の HTML でも同じ。実機では確かめていない
        const item = list(page).getByText("千葉県");
        await (engine === "webkit" ? item.click() : item.tap());
        await settle(page);
        same(
          "候補を選択して閉じる",
          [await input.inputValue(), await list(page).count()],
          ["千葉県", 0],
        );
        await page.locator("#switch").getByText("メール通知").tap();
        same(
          "Switch のタップ",
          await page
            .locator("#switch")
            .getByRole("switch", { name: "メール通知", exact: true })
            .isChecked(),
          false,
        );
      },
      { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    );

  /* 日本語の変換。Chromium だけが、変換中の状態を外から作れる */
  if (engine === "chromium")
    await group("日本語の変換", async (page) => {
      const cdp = await page.context().newCDPSession(page);
      const compose = async (text) => {
        await cdp.send("Input.imeSetComposition", {
          text,
          selectionStart: text.length,
          selectionEnd: text.length,
        });
        await settle(page);
      };
      const enter = { key: "Process", code: "Enter", windowsVirtualKeyCode: 229 };
      const input = page.getByTestId("form").getByRole("combobox").nth(0);
      await input.click();
      for (const text of ["け", "けい", "けいり"]) await compose(text);
      same(
        "変換中も、よみがなで絞り込む",
        [await input.inputValue(), await items(page)],
        ["けいり", ["経理部"]],
      );
      await compose("経理");
      await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...enter });
      await settle(page);
      same(
        "変換中の Enter では選択しない",
        [await list(page).count(), await input.inputValue()],
        [1, "経理"],
      );
      await cdp.send("Input.insertText", { text: "経理" });
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...enter });
      await settle(page);
      same(
        "変換を確定しても、一覧は開いたまま",
        [await list(page).count(), await input.inputValue()],
        [1, "経理"],
      );
      await page.keyboard.press("Enter");
      await settle(page);
      same(
        "次の Enter で選択する",
        [await list(page).count(), await input.inputValue()],
        [0, "経理部"],
      );
    });
});
