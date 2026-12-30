// キーの長押しとダブルクリックで、2 回以上実行されたり、開いた先のボタンまで押されたりしないことを、確認画面で確かめる。
//   pnpm check:press            3 つのブラウザを同時に動かす
//   pnpm check:press chromium   1 つだけ動かす
import { check, settle, slowFrames, until } from "./lib/check.mjs";

await check("#press", async ({ engine, group, same }) => {
  const section = (page) => page.locator("#press");
  const button = (page, name) => section(page).getByRole("button", { name, exact: true });
  const counts = async (page) => JSON.parse(await page.getByTestId("press-counts").innerText());
  // 押し続ける。離すまでの間に、キーリピートの keydown が続けて届く
  const hold = async (page, key = "Enter", times = 6) => {
    for (let count = 0; count < times; count++) {
      await page.keyboard.down(key);
      await page.waitForTimeout(60);
    }
    await page.keyboard.up(key);
    await settle(page, 100);
  };
  const isFocused = (locator) => locator.evaluate((e) => document.activeElement === e);

  await group("ボタンの長押し", async (page) => {
    await button(page, "計算する").focus();
    await hold(page);
    await section(page).getByRole("link", { name: "リンクの形のボタン" }).focus();
    await hold(page);
    await button(page, "長押しで送信").focus();
    await hold(page);
    same("それぞれ 1 回だけ実行する", await counts(page), { 計算: 1, リンク: 1, 送信: 1 });
    const note = page.getByLabel("長押しの備考");
    await note.focus();
    await hold(page);
    same("文字の入力欄では、押し続けた分だけ改行する", await note.inputValue(), "\n".repeat(6));
  });

  await group("Dialog と Popover", async (page) => {
    const dialog = page.locator("dialog[open]");
    await button(page, "実行の確認").focus();
    await hold(page);
    same("開いた先の素のボタンを実行しない", [await dialog.count(), await counts(page)], [1, {}]);
    await dialog.getByRole("button", { name: "閉じて戻る" }).focus();
    await hold(page);
    same(
      "閉じるボタンの長押しで、開き直さない",
      [await dialog.count(), await isFocused(button(page, "実行の確認"))],
      [0, true],
    );
    await button(page, "名前の入力").focus();
    await hold(page);
    same("開いた先の入力欄で、送信しない", [await dialog.count(), await counts(page)], [1, {}]);
    await page.keyboard.press("Enter");
    same("離してから押すと、送信する", await counts(page), { "Dialog の送信": 1 });
    await page.keyboard.press("Escape");
    await button(page, "条件の表示").focus();
    await hold(page);
    same(
      "Popover の中のボタンを実行しない",
      [await page.getByRole("dialog", { name: "条件" }).isVisible(), await counts(page)],
      [true, { "Dialog の送信": 1 }],
    );
    await page.keyboard.press("Enter");
    same("離してから押すと、実行する", await counts(page), { "Dialog の送信": 1, Popover: 1 });
    await page.keyboard.press("Escape");
    // 閉じるボタンに最初のフォーカスを置く Dialog
    await page.getByRole("button", { name: "サンプル商事を削除" }).focus();
    await hold(page, "Enter", 7);
    same("確認の Dialog が、開閉を繰り返さない", await dialog.count(), 1);
  });

  await group("ダブルクリック", async (page) => {
    const dialog = page.locator("dialog[open]");
    const trigger = button(page, "実行の確認");
    // 開いた Dialog がボタンに重ならない位置にする
    await trigger.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 200));
    const { x, y } = await trigger.boundingBox();
    // 登録は 1 回だけ。やり直すたびに登録すると、1 回のクリックが 2 つ記録され、間隔を 0ms と計算してしまう
    await page.evaluate(() =>
      window.addEventListener("pointerdown", (event) => window.presses.push(event.timeStamp), true),
    );
    // 2 回のクリックの間隔。短いものと、OS の標準に近いもの
    for (const interval of [80, 350]) {
      // 負荷が高いと、2 回目のクリックが遅れて、ダブルクリックの間隔（500ms）を過ぎることがある。その場合はやり直す
      for (let attempt = 0; attempt < 8; attempt++) {
        await page.evaluate(() => (window.presses = []));
        await page.mouse.move(x + 10, y + 10);
        await page.mouse.down({ clickCount: 1 });
        await page.mouse.up({ clickCount: 1 });
        await page.waitForTimeout(interval);
        await page.mouse.down({ clickCount: 2 });
        await page.mouse.up({ clickCount: 2 });
        const [first, second] = await page.evaluate(() => window.presses);
        if (second - first < 480) break;
        await settle(page, 600);
        await page.keyboard.press("Escape");
        await settle(page);
      }
      await settle(page, 400);
      same(`間隔 ${interval}ms: 開いたままにする`, await dialog.count(), 1);
      await settle(page, 300);
      // 続けて背面を押せば閉じる
      if (await dialog.count()) await page.mouse.click(x + 10, y + 10);
      same(
        `間隔 ${interval}ms: あとから背面を押すと閉じる`,
        await until(() => dialog.count(), 0),
        0,
      );
    }
  });

  // 画面の処理が詰まると、押した時刻と、処理する時刻がずれる。押した時刻で判定していることを確かめる。
  // 処理した時刻で判定すると、1 つ目が失敗する。Chromium と Firefox は、止めた処理より先にクリックを処理して、
  // どちらの判定でも通ることがある。WebKit では毎回失敗する
  await group("処理が詰まっているときのダブルクリック", async (page) => {
    const dialog = page.locator("dialog[open]");
    const trigger = button(page, "実行の確認");
    await trigger.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 200));
    const { x, y } = await trigger.boundingBox();
    await page.evaluate(() => {
      window.block = (ms) => {
        const end = performance.now() + ms;
        while (performance.now() < end);
      };
      window.addEventListener("pointerdown", (event) => window.presses.push(event.timeStamp), true);
      // 開く処理を遅らせる。1 回目のクリックだけを止める
      window.addEventListener(
        "click",
        () => {
          const ms = window.beforeOpen;
          window.beforeOpen = 0;
          if (ms) window.block(ms);
        },
        true,
      );
    });
    const press = async (clickCount) => {
      await page.mouse.down({ clickCount });
      await page.mouse.up({ clickCount });
    };
    /** wait ミリ秒あけて 2 回押し、押した間隔を返す */
    const pressTwice = async ({ beforeOpen = 0, afterOpen = 0, wait }) => {
      await page.evaluate((ms) => {
        window.presses = [];
        window.beforeOpen = ms;
      }, beforeOpen);
      await page.mouse.move(x + 10, y + 10);
      // 開く処理を止めている間に 2 回目を押すので、1 回目が終わるのを待たない
      const first = press(1);
      if (!beforeOpen) await first;
      if (afterOpen) {
        await until(() => dialog.count(), 1);
        await new Promise((resolve) => setTimeout(resolve, wait - 100));
        await page.evaluate((ms) => void setTimeout(() => window.block(ms), 0), afterOpen);
        await new Promise((resolve) => setTimeout(resolve, 100));
      } else await new Promise((resolve) => setTimeout(resolve, wait));
      await Promise.all([first, press(2)]);
      await settle(page, 400);
      const [start, end] = await page.evaluate(() => window.presses);
      return end - start;
    };
    /** 負荷が高いと、押す間隔がずれる。確かめたい間隔になるまでやり直す */
    const attempt = async (options, isWanted) => {
      for (let count = 0; count < 8; count++) {
        if (isWanted(await pressTwice(options))) return true;
        await settle(page, 600);
        if (await dialog.count()) await page.keyboard.press("Escape");
        await until(() => dialog.count(), 0);
      }
      return false;
    };
    const close = async () => {
      await settle(page, 600);
      await page.keyboard.press("Escape");
      await until(() => dialog.count(), 0);
    };
    // Firefox は、止めている間に押した分の時刻が、止め終わったあとになることがあり、確かめたい間隔を作れない
    if (engine !== "firefox") {
      same(
        "開いたあとに詰まっても、開いたままにする",
        [await attempt({ afterOpen: 900, wait: 100 }, (ms) => ms < 480), await dialog.count()],
        [true, 1],
      );
      await close();
      same(
        "開く処理が遅れて、2 回目のほうが先に押されていても、開いたままにする",
        [await attempt({ beforeOpen: 700, wait: 100 }, (ms) => ms < 480), await dialog.count()],
        [true, 1],
      );
      await close();
    }
    same(
      "間隔をあけて押したときは、詰まっていても閉じる",
      [
        await attempt({ afterOpen: 900, wait: 900 }, (ms) => ms > 700),
        await until(() => dialog.count(), 0),
      ],
      [true, 0],
    );
  });

  // 描画が遅れると、ダブルクリックの 2 回目を押してから離すまでの間に開く。離した場所は背面になる
  await group("押している間に開く Dialog", async (page) => {
    const dialog = page.locator("dialog[open]");
    const trigger = button(page, "実行の確認");
    // 何もない場所で押す。ボタンの上で押すと、離したときにもう一度開く
    const { x, y } = { x: 1275, y: 450 };
    await page.mouse.move(x, y);
    const open = async () => {
      await trigger.evaluate((e) => e.click());
      await until(() => dialog.count(), 1);
    };
    for (const [name, options] of [
      ["左", {}],
      ["右", { button: "right" }],
    ]) {
      await page.mouse.down(options);
      await open();
      await page.mouse.up(options);
      await settle(page, 600);
      same(`${name}ボタン: 離しても、開いたままにする`, await dialog.count(), 1);
      await page.mouse.click(x, y);
      same(`${name}ボタン: そのあと背面を押すと閉じる`, await until(() => dialog.count(), 0), 0);
      // 離したことが届かないときと同じ状態
      await page.mouse.down(options);
      await open();
      await page.keyboard.press("Escape");
      same(`${name}ボタン: 離す前でも、Esc 1 回で閉じる`, await until(() => dialog.count(), 0), 0);
      await page.mouse.up(options);
      await settle(page, 600);
    }
    // 離しても click が届かない場合。Android の「戻る」は操作できないので、同じ cancel だけを送る。実機では確かめていない
    const goBack = () =>
      dialog.evaluate((e) => void e.dispatchEvent(new Event("cancel", { cancelable: true })));
    await page.mouse.down();
    await open();
    await page.evaluate(() => void window.dispatchEvent(new PointerEvent("pointercancel")));
    // 指の場合は cancel が遅れて届くので、部品は離してから 0.5 秒待って忘れる
    await settle(page, 600);
    await goBack();
    same(
      "押した操作が取り消されたあと、「戻る」の 1 回目で閉じる",
      await until(() => dialog.count(), 0),
      0,
    );
    await page.mouse.up();
    await settle(page, 600);
    // 指で押す操作は、Chromium でだけ送れる
    if (engine === "chromium") {
      const session = await page.context().newCDPSession(page);
      const touch = (type, touchPoints) =>
        session.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [{ x, y }]);
      // 長押しとみなされる時間
      await page.waitForTimeout(900);
      await open();
      await touch("touchEnd", []);
      await settle(page, 600);
      same("指で長押しして開いても、離したときに閉じない", await dialog.count(), 1);
      await page.mouse.click(x, y);
      same("指で開いたあとも、背面を押すと閉じる", await until(() => dialog.count(), 0), 0);
      await touch("touchStart", [{ x, y }]);
      await page.waitForTimeout(900);
      await open();
      await touch("touchEnd", []);
      await settle(page, 600);
      await goBack();
      same(
        "指で長押しして開いたあと、「戻る」の 1 回目で閉じる",
        await until(() => dialog.count(), 0),
        0,
      );
    }
    // 押したあとで初めて描いた Dialog
    await page.mouse.down();
    await page.evaluate(async () => {
      const { createDialogBehavior } = await import("/packages/core/src/dialog/dialog-behavior.ts");
      document.body.insertAdjacentHTML(
        "beforeend",
        '<dialog id="late" closedby="any"><button>中</button><div data-part="layer"></div></dialog>',
      );
      const element = document.getElementById("late");
      const behavior = createDialogBehavior();
      behavior.attach(element);
      const setOpen = () => behavior.sync(false, {});
      element.addEventListener("cancel", (event) =>
        behavior.onCancel(event, { closedby: "any", setOpen }),
      );
      window.openLate = () => behavior.sync(true, { id: "late", modal: true });
      window.openLate();
    });
    await page.mouse.up();
    await settle(page, 600);
    same("押したあとで初めて描いても、開いたままにする", await dialog.count(), 1);
    await page.mouse.click(x, y);
    same(
      "初めて描いた Dialog も、あとから背面を押すと閉じる",
      await until(() => dialog.count(), 0),
      0,
    );
    // 開いた直後の Chromium は、背面を押した pointerdown を、dialog ではなく html に届けることがある。
    // いつ起きるかを決められないので、同じ順番でイベントを送る
    const kept = await page.evaluate(() => {
      const element = document.getElementById("late");
      window.openLate();
      document.documentElement.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      element.dispatchEvent(new Event("cancel", { cancelable: true }));
      return element.open;
    });
    same("開いた直後に背面を押した対象が html でも、開いたままにする", kept, true);
  });

  await group("Menu と Select", async (page) => {
    const select = section(page).getByRole("combobox", { name: "権限", exact: true });
    for (const key of ["Enter", "Space"]) {
      await button(page, "操作の一覧").focus();
      await hold(page, key);
      same(
        `${key}: Menu を開いたままにし、項目を選択しない`,
        [await page.getByRole("menu", { name: "操作の一覧" }).isVisible(), await counts(page)],
        [true, {}],
      );
      await page.keyboard.press("Escape");
      await settle(page, 100);
      await select.focus();
      await hold(page, key);
      same(
        `${key}: Select を開いたままにし、項目を選択しない`,
        [await select.getAttribute("aria-expanded"), await select.innerText()],
        ["true", "権限を選択"],
      );
      await page.keyboard.press("Escape");
      await settle(page, 100);
    }
    await button(page, "操作の一覧").focus();
    await page.keyboard.press("Enter");
    await settle(page, 100);
    await hold(page);
    same(
      "項目の長押しでは 1 回だけ実行し、開き直さない",
      [await counts(page), await button(page, "操作の一覧").getAttribute("aria-expanded")],
      [{ Menu: 1 }, "false"],
    );
  });

  // 負荷が高いと、次のフレームまでに時間がかかる。Zag.js は次のフレームでフォーカスと強調を移すので、
  // フレームを遅らせて、その前に次のキーを押す
  await group("開いた直後のキー", async (page) => {
    const press = async (locator, ...keys) => {
      await locator.focus();
      await slowFrames(page, 500);
      for (const key of keys) await page.keyboard.press(key);
      await slowFrames(page, 0);
      await settle(page, 700);
    };
    const menu = button(page, "操作の一覧");
    const select = section(page).getByRole("combobox", { name: "権限", exact: true });
    const input = section(page).getByRole("combobox", { name: "権限（検索）" });
    const highlighted = (role) =>
      page.locator(`[role="${role}"][data-highlighted]`).filter({ visible: true }).allInnerTexts();

    await press(menu, "ArrowDown", "Enter");
    same(
      "Menu: ↓ と Enter で、最初の項目を実行する",
      [await menu.getAttribute("aria-expanded"), await counts(page)],
      ["false", { Menu: 1 }],
    );
    await press(menu, "Enter", "Enter");
    same(
      "Menu: Enter を 2 回押しても同じ",
      [await menu.getAttribute("aria-expanded"), await counts(page)],
      ["false", { Menu: 2 }],
    );
    await press(menu, "ArrowDown", "ArrowDown");
    same("Menu: ↓ を 2 回押すと、2 つ目を強調する", await highlighted("menuitem"), ["削除する"]);
    await page.keyboard.press("Escape");
    await settle(page);
    same("Menu: 閉じると、開いたボタンにフォーカスを戻す", await isFocused(menu), true);
    await press(select, "ArrowDown", "Enter");
    same(
      "Select: ↓ と Enter で、最初の項目を選択する",
      [await select.getAttribute("aria-expanded"), await select.innerText()],
      ["false", "管理者"],
    );
    await press(input, "ArrowDown", "Enter");
    same(
      "Combobox: フォームを送信せず、開いたままにする",
      [await input.getAttribute("aria-expanded"), await highlighted("option"), await counts(page)],
      ["true", ["管理者"], { Menu: 2 }],
    );
    await page.keyboard.press("Enter");
    await settle(page);
    same(
      "Combobox: もう一度 Enter を押すと選択する",
      [await input.inputValue(), await counts(page)],
      ["管理者", { Menu: 2 }],
    );
  });

  await group("Combobox", async (page) => {
    const input = section(page).getByRole("combobox", { name: "権限（検索）" });
    await input.click();
    await page.keyboard.type("編集");
    await settle(page, 150);
    await hold(page);
    same(
      "Enter の長押しで、選択だけをして送信しない",
      [await input.inputValue(), await counts(page)],
      ["編集者", {}],
    );
  });

  await group("Tag", async (page) => {
    const tags = page
      .locator('#tag [data-scope="tag"][data-part="group"]')
      .first()
      .locator('[data-part="remove"]');
    const before = await tags.count();
    await tags.first().focus();
    await hold(page);
    same("外すボタンの長押しで、1 つだけ外す", before - (await tags.count()), 1);
  });
});
