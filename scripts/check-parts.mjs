// Avatar・IconButton・Actions・Link・PasswordInput・Card・AppShell・Sidebar と、Popover の anchor を、確認画面で確かめる。
//   pnpm check:parts            3 つのブラウザを同時に動かす
//   pnpm check:parts chromium   1 つだけ動かす
// page.css がアプリで書いた要素に付ける、フォーカスの枠も確かめる
import { readFileSync } from "node:fs";
import { check, holdUntil, settle } from "./lib/check.mjs";

await check("#password-input", async ({ engine, group, same }) => {
  const tab = engine === "webkit" ? "Alt+Tab" : "Tab";
  const button = (page, name) => page.getByRole("button", { name, exact: true });
  const box = (locator) =>
    locator.evaluate((e) => {
      const { width, height } = e.getBoundingClientRect();
      return [width, height];
    });

  await group("Avatar", async (page) => {
    const item = (title) =>
      page
        .locator("#avatar .item")
        .filter({ hasText: title })
        .locator('[data-scope="avatar"][data-part="root"]');
    same(
      "大きさ",
      await item("size").evaluateAll((all) => all.map((e) => e.getBoundingClientRect().width)),
      [24, 32, 40, 48, 64, 96],
    );
    same("標準では読み上げない", await item("size").first().getAttribute("aria-hidden"), "true");
    same("先頭の 1 文字", await item("名前の文字").allInnerTexts(), ["S", "𠮷", "高", "🍊", ""]);
    same(
      "画像を読み込むと、文字を消す",
      await item("画像")
        .first()
        .evaluate((e) => [e.innerText, e.querySelector("img").complete]),
      ["", true],
    );
    same(
      "読み込めない画像は、文字にする",
      await item("読み込めない画像").evaluate((e) => [e.innerText, e.querySelector("img")]),
      ["佐", null],
    );
    same(
      "aria-label で名前を付ける",
      await page.getByRole("img", { name: "山田 太郎" }).count(),
      1,
    );
  });

  await group("IconButton", async (page) => {
    const round = button(page, "検索（丸、md）");
    const [width, height] = await box(round);
    same("正方形になる", width === height && width > 0, true);
    same(
      "round は、角丸が高さの半分以上になる",
      await round.evaluate(
        (e) => Number.parseFloat(getComputedStyle(e).borderTopLeftRadius) >= e.offsetHeight / 2,
      ),
      true,
    );
    same(
      "asChild でリンクになる",
      await page.getByRole("link", { name: "Checkbox へ移動" }).count(),
      2,
    );
    await button(page, "もっと見る").click();
    await page.getByRole("menuitem", { name: "複製" }).waitFor();
    same(
      "Menu を開くボタンになる",
      await button(page, "もっと見る").getAttribute("aria-expanded"),
      "true",
    );
    await page.keyboard.press("Escape");
    // Zag.js は、英語の aria-label を渡してくる
    await button(page, "成功").click();
    same(
      "Toast の閉じるボタンの名前",
      await page
        .locator('[data-scope="toast"][data-part="close"] button')
        .getAttribute("aria-label"),
      "通知を閉じる",
    );
    await button(page, "検索を実行").click();
    same(
      "フォームを送信する",
      await page.getByTestId("icon-button-result").innerText(),
      "送信しました",
    );
  });

  await group("Actions と Card の配置", async (page) => {
    // 先頭のボタンの左端と、最後のボタンの右端が、枠の端に接しているか
    const edges = (locator) =>
      locator.evaluate((e) => {
        const frame = e.getBoundingClientRect();
        const near = (a, b) => Math.abs(a - b) < 1;
        return [
          near(e.firstElementChild.getBoundingClientRect().left, frame.left),
          near(e.lastElementChild.getBoundingClientRect().right, frame.right),
        ];
      });
    const actions = page.locator('#actions [data-scope="actions"]');
    same("標準は右寄せ", await edges(actions.nth(0)), [false, true]);
    same("start は左寄せ", await edges(actions.nth(1)), [true, false]);
    same("between は両端", await edges(actions.nth(2)), [true, true]);
    same(
      "Card の footer は右寄せ",
      await edges(page.locator('#card [data-part="footer"]').first()),
      [false, true],
    );
    same(
      "Card の見出しのレベル",
      await page
        .locator('#card [data-part="title"]')
        .evaluateAll((all) => all.map((e) => e.tagName)),
      ["H3", "H3", "H4"],
    );
  });

  await group("Link", async (page) => {
    const guide = page.getByRole("link", { name: "ご利用ガイド" });
    same(
      "下線がある",
      await guide.evaluate((e) => getComputedStyle(e).textDecorationLine),
      "underline",
    );
    same(
      "文字の大きさは周りと同じ",
      await guide.evaluate(
        (e) => getComputedStyle(e).fontSize === getComputedStyle(e.parentElement).fontSize,
      ),
      true,
    );
    same("asChild で className が残る", await page.locator("#link a.router-link").count(), 1);
    await button(page, "認証コードを再送信").click();
    same("button に付けても押せる", await page.getByTestId("link-count").innerText(), "1");
    same(
      "button の書体は周りと同じ",
      await button(page, "認証コードを再送信").evaluate((e) => {
        const [own, around] = [e, e.parentElement].map((x) => getComputedStyle(x));
        return ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing"].filter(
          (key) => own[key] !== around[key],
        );
      }),
      [],
    );
  });

  await group("PasswordInput の表示の切り替え", async (page) => {
    const form = page.getByTestId("password-form");
    const input = form.locator("input");
    const toggle = form.locator('[data-part="trigger"]');
    const state = async () => [
      await input.getAttribute("type"),
      await toggle.getAttribute("aria-label"),
    ];
    await input.fill("secret");
    same("最初は隠す", await state(), ["password", "パスワードを表示"]);
    await input.evaluate((e) => e.setSelectionRange(3, 3));
    await toggle.click();
    same("クリックで表示する", await state(), ["text", "パスワードを非表示"]);
    same(
      "入力欄のフォーカスを保つ",
      await input.evaluate((e) => document.activeElement === e),
      true,
    );
    await page.keyboard.press(tab);
    same("Tab でボタンに移る", await toggle.evaluate((e) => document.activeElement === e), true);
    await page.keyboard.press("Space");
    same("Space で隠す", await state(), ["password", "パスワードを表示"]);
    await page.keyboard.press("Enter");
    same(
      "Enter で表示する。フォームは送信しない",
      [...(await state()), await page.getByTestId("password-result").innerText()],
      ["text", "パスワードを非表示", ""],
    );
    await input.press("Enter");
    same(
      "送信すると隠す",
      [...(await state()), await page.getByTestId("password-result").innerText()],
      ["password", "パスワードを表示", "secret"],
    );
    await toggle.click();
    await form.getByRole("button", { name: "リセット" }).click();
    same(
      "リセットすると隠す",
      [...(await state()), await input.inputValue()],
      ["password", "パスワードを表示", ""],
    );
  });

  await group("PasswordInput の状態", async (page) => {
    const field = page.locator('#password-input [data-scope="field"][data-invalid]');
    const input = page.getByLabel("新しいパスワード", { exact: true });
    same(
      "Field の説明・エラー・必須が渡る",
      await input.evaluate((e) => [
        e
          .getAttribute("aria-describedby")
          .split(" ")
          .map((id) => document.getElementById(id).innerText),
        e.getAttribute("aria-invalid"),
        e.required,
        e.getAttribute("autocomplete"),
      ]),
      [
        ["8 文字以上で入力してください。", "英字と数字を含めてください。"],
        "true",
        true,
        "new-password",
      ],
    );
    same(
      "ボタンは入力欄を指す",
      await field.locator("button").getAttribute("aria-controls"),
      await input.getAttribute("id"),
    );
    same(
      "標準の autocomplete",
      await page.getByLabel("パスワード（未入力）").getAttribute("autocomplete"),
      "current-password",
    );
    const near = (name) =>
      page
        .locator('[data-scope="password-input"][data-part="control"]')
        .filter({ has: page.getByLabel(name, { exact: true }) });
    same(
      "無効なときは、ボタンも押せない",
      await near("パスワード（無効）").locator("button").isDisabled(),
      true,
    );
    await near("パスワード（読み取り専用）").locator("button").click();
    same(
      "読み取り専用でも、表示を切り替えられる",
      await page.getByLabel("パスワード（読み取り専用）").getAttribute("type"),
      "text",
    );
    same(
      "高さは Input と同じ",
      (await box(near("パスワード（未入力）")))[1],
      (
        await box(page.locator('[data-scope="input"][data-part="root"]:not([data-size])').first())
      )[1],
    );
    await page.getByLabel("パスワード（未入力）").focus();
    same(
      "フォーカスの輪は枠に出る",
      await near("パスワード（未入力）").evaluate((e) => getComputedStyle(e).outlineStyle),
      "solid",
    );
  });

  await group("page.css のフォーカスの枠", async (page) => {
    const ring = "rgb(255, 0, 255)";
    const ringOf = (selector) =>
      page.evaluate((selector) => {
        const element = document.querySelector(selector);
        element.focus();
        const { outlineStyle, outlineColor, outlineOffset } = getComputedStyle(element);
        return outlineStyle === "none"
          ? "none"
          : `${outlineStyle} ${outlineColor} ${outlineOffset}`;
      }, selector);
    const parts = {
      Button: '[data-scope="button"][data-part="root"]:enabled',
      入力欄: '[data-scope="input"][data-part="root"]:enabled',
      Checkbox: '[data-scope="checkbox"][data-part="control"]:enabled',
    };
    const readParts = async () => {
      const all = {};
      for (const [name, selector] of Object.entries(parts)) all[name] = await ringOf(selector);
      return all;
    };
    await page.addStyleTag({
      content: `:root, [data-theme] { --ui-color-ring: ${ring} !important }`,
    });
    await page.evaluate(() =>
      document.body.insertAdjacentHTML(
        "beforeend",
        '<div id="own"><a href="#own">リンク</a><button>ボタン</button><a class="own" href="#own">変更したリンク</a></div>',
      ),
    );
    // 最後の操作がキーボードなら、focus() で移っても :focus-visible になる
    await page.keyboard.press("Shift");
    const before = await readParts();
    await page.addStyleTag({ content: readFileSync("packages/styles/page.css", "utf8") });
    same(
      "アプリで書いたリンクとボタンの枠が、Button と同じになる",
      [await ringOf("#own a"), await ringOf("#own button")],
      [before.Button, before.Button],
    );
    same("Button の枠は --ui-color-ring の色", before.Button.includes(ring), true);
    same("部品の枠は変わらない", await readParts(), before);
    await page.evaluate(() => (document.body.tabIndex = -1));
    same("body には表示しない", await ringOf("body"), "none");
    await page.addStyleTag({ content: "@layer utilities { .own { outline-style: none } }" });
    same("Tailwind と同じレイヤーのクラスで消せる", await ringOf("#own .own"), "none");
  });

  await group("AppShell", async (page) => {
    const shell = page.locator('#app-shell [data-scope="app-shell"][data-part="root"]').first();
    const log = page.getByRole("log", { name: "メッセージ（md）" });
    const composer = shell.getByTestId("composer");
    const widths = () =>
      shell.evaluate((e) =>
        [...e.children].map((child) => Math.round(child.getBoundingClientRect().width)),
      );
    // 枠の上端からの位置
    const top = (locator) =>
      locator.evaluate((e) =>
        Math.round(
          e.getBoundingClientRect().top -
            e.closest('[data-part="root"][data-scope="app-shell"]').getBoundingClientRect().top,
        ),
      );
    same("左の欄は 256px", (await widths())[0], 256);
    const before = await top(composer);
    await log.focus();
    const isEnd = () =>
      log.evaluate(
        (e) => e.scrollTop > 100 && Math.abs(e.scrollHeight - e.clientHeight - e.scrollTop) < 2,
      );
    same(
      "Body の中だけがスクロールする",
      [await holdUntil(page, "End", isEnd), await top(composer)],
      [true, before],
    );
    same(
      "フォーカスの輪は内側",
      await log.evaluate((e) => Number.parseFloat(getComputedStyle(e).outlineOffset) < 0),
      true,
    );
    // VisuallyHidden が Body の外を基準に置かれると、枠がスクロールするようになる
    same(
      "枠はスクロールしない",
      await shell.evaluate((e) => e.scrollHeight === e.clientHeight),
      true,
    );
    await shell.getByRole("button", { name: "スレッド", exact: true }).click();
    same("右の欄は 384px", (await widths())[2], 384);
    await page.setViewportSize({ width: 1000, height: 900 });
    same(
      "狭い画面では、右の欄を本文の場所に表示する",
      [
        await log.isVisible(),
        await page.getByRole("complementary", { name: "スレッド" }).isVisible(),
      ],
      [false, true],
    );
    await shell.getByRole("button", { name: "スレッドを閉じる" }).click();
    same("閉じると、本文に戻る", await log.isVisible(), true);
  });

  await group("Sidebar", async (page) => {
    const nav = page.getByRole("navigation", { name: "メニュー（md）" });
    const link = (name) => nav.getByRole("link", { name });
    const height = async (locator) => (await box(locator))[1];
    same(
      "見出しが一覧の名前になる",
      await nav.getByRole("list", { name: "チャンネル" }).getByRole("listitem").count(),
      3,
    );
    same(
      "項目の高さ",
      [
        await height(link("ホーム")),
        await height(
          page
            .getByRole("navigation", { name: "メニュー（sm）" })
            .getByRole("link", { name: "ホーム" }),
        ),
      ],
      [32, 28],
    );
    same(
      "子が付けた aria-current を残す",
      await nav.locator('[aria-current="page"]').allInnerTexts(),
      ["ホーム"],
    );
    await link("請求").click();
    same("現在のページが変わる", await nav.locator('[aria-current="page"]').allInnerTexts(), [
      "請求",
    ]);
    same(
      "未読を説明として伝える",
      [
        await link("請求").getAttribute("aria-description"),
        await link("検索").getAttribute("aria-description"),
      ],
      ["未読あり", null],
    );
    same(
      "件数の前に「メンション」と読み上げる",
      await link("全体連絡").evaluate((e) => e.textContent),
      "全体連絡メンション3",
    );
    same(
      "長い名前を省略し、列は広がらない",
      await link(/契約の更新/).evaluate((e) => [
        e.querySelector('[data-part="menu-label"]').scrollWidth >
          e.querySelector('[data-part="menu-label"]').clientWidth,
        e.getBoundingClientRect().right <= e.closest("aside").getBoundingClientRect().right,
      ]),
      [true, true],
    );
  });

  await group("Button の幅", async (page) => {
    const cancel = button(page, "キャンセル").first();
    // 幅の足りない行に、長い文と並べる
    const [width, height] = await cancel.evaluate((element) => {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;width:8rem";
      const text = document.createElement("span");
      text.textContent = "とても長い名前".repeat(5);
      const copy = element.cloneNode(true);
      row.append(text, copy);
      document.querySelector("main").append(row);
      const result = [
        copy.scrollWidth <= copy.clientWidth && copy.clientWidth > 80,
        copy.scrollHeight <= copy.clientHeight,
      ];
      row.remove();
      return result;
    });
    same("狭い行でも縮まず、文字を折り返さない", [width, height], [true, true]);
  });

  await group("Popover の anchor", async (page) => {
    const opener = (n) => button(page, `${n} 行目にリアクション`);
    const popover = page.getByRole("dialog", { name: "リアクションを選択" });
    const focused = (locator) => locator.evaluate((e) => document.activeElement === e);
    for (const n of [1, 3]) {
      await opener(n).click();
      await popover.waitFor();
      await settle(page, 250);
      const [a, b] = [await opener(n).boundingBox(), await popover.boundingBox()];
      same(
        `${n} 行目のボタンの下に、左端をそろえて表示する`,
        [Math.abs(a.x - b.x) <= 1, Math.round(b.y - a.y - a.height)],
        [true, 8],
      );
      same("中の欄にフォーカスが移る", await focused(page.getByLabel("リアクションを検索")), true);
      await page.keyboard.press("Escape");
      await popover.waitFor({ state: "detached" });
      same("Esc で閉じると、ボタンにフォーカスが戻る", await focused(opener(n)), true);
    }
    await opener(1).click();
    await page.getByLabel("リアクションを検索").waitFor();
    // 一覧のスクロールなどで、基準のボタンが見えなくなった状態
    await opener(1).evaluate((e) => {
      e.parentElement.style.cssText = "height:0;overflow:hidden";
    });
    await settle(page, 300);
    same(
      "基準のボタンが隠れても、表示したままにする",
      await popover.evaluate((e) => {
        const { x, y, width, height } = e.getBoundingClientRect();
        return e.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      }),
      true,
    );
    await opener(1).evaluate((e) => {
      e.parentElement.style.cssText = "";
    });
    await page.keyboard.press("Escape");
    await popover.waitFor({ state: "detached" });
    await opener(2).click();
    await popover.getByRole("button", { name: "確認済み" }).click();
    same(
      "選択して閉じても、ボタンにフォーカスが戻る",
      [await page.getByTestId("reaction").innerText(), await focused(opener(2))],
      ["2 行目にリアクション: 確認済み", true],
    );
    await opener(1).click();
    await page.getByLabel("リアクションを検索").waitFor();
    await opener(3).click();
    await settle(page, 300);
    const [a, b] = [await opener(3).boundingBox(), await popover.boundingBox()];
    same("別のボタンを押すと、そのボタンの近くに移る", b && Math.abs(a.x - b.x) <= 1, true);
    await page.keyboard.press("Escape");
    await popover.waitFor({ state: "detached" });
    same("閉じると、最後に押したボタンにフォーカスが戻る", await focused(opener(3)), true);
  });
});
