// Dialog の最初のフォーカスと、閉じたときに中身を消す動き、Toast の位置を、確認画面で確かめる。
//   pnpm check:dialog            3 つのブラウザを同時に動かす
//   pnpm check:dialog chromium   1 つだけ動かす
import { check, settle, until } from "./lib/check.mjs";

// 確認画面の「取得してから編集」が Dialog を開くまでの時間
const FETCH_MS = 800;
/** 通信が終わるのを、時間ではなく finishFetch で決める。負荷が高いと、待つ間の操作より先に開いてしまうため */
const holdFetch = (page) =>
  page.evaluate((ms) => {
    const original = window.setTimeout;
    window.setTimeout = (run, delay, ...rest) => {
      if (delay !== ms) return original(run, delay, ...rest);
      window.finishFetch = run;
      return 0;
    };
  }, FETCH_MS);
const finishFetch = (page) => page.evaluate(() => window.finishFetch());

await check("#dialog-form", async ({ engine, group, same }) => {
  const button = (page, name) => page.getByRole("button", { name, exact: true });
  const dialog = (page) => page.locator("dialog[open]");
  const focused = (page, name) =>
    page.getByLabel(name, { exact: true }).evaluate((e) => document.activeElement === e);
  // 閉じている Dialog の中身。Toast を置く入れ物だけが残る
  const closed = (page, index) =>
    page
      .locator("#dialog-form dialog")
      .nth(index)
      .evaluate((e) => [e.open, [...e.children].map((child) => child.dataset.part)]);

  for (const [index, name] of ["コメント", "メモ"].entries()) {
    await group(`${name}の Dialog`, async (page) => {
      const input = page.getByLabel(`${name}の内容`, { exact: true });
      const open = button(page, `${name}を追加`);
      same("開く前は、中身を描かない", await closed(page, index), [false, ["layer"]]);
      await open.click();
      await dialog(page).waitFor();
      same("開くと、入力欄にフォーカスが移る", await focused(page, `${name}の内容`), true);

      await input.fill("変更した内容");
      await dialog(page).getByRole("button", { name: "閉じる" }).click();
      await page.waitForFunction(
        (i) => document.querySelectorAll("#dialog-form dialog")[i].children.length === 1,
        index,
      );
      same("閉じると、中身を消す", await closed(page, index), [false, ["layer"]]);
      same(
        "開いたボタンにフォーカスが戻る",
        await open.evaluate((e) => document.activeElement === e),
        true,
      );

      await open.click();
      same("開き直すと、最初の値に戻る", await input.inputValue(), "確認しました。");
      same("開き直しても、入力欄にフォーカスが移る", await focused(page, `${name}の内容`), true);

      // 中の一覧を開いて閉じてから送信しても、エラーにならない
      await page.getByRole("combobox", { name: `${name}の公開範囲` }).focus();
      await page.keyboard.press("Enter");
      await page.getByRole("option", { name: "担当者のみ" }).waitFor();
      await page.keyboard.press("Escape");
      await dialog(page).getByRole("button", { name: "追加", exact: true }).click();
      same("送信した値を受け取る", await page.getByTestId(name).innerText(), "確認しました。");
    });
  }

  await group("閉じたあとのフォーカス", async (page) => {
    const remove = (name) => button(page, `${name}を削除`);
    const isFocused = (locator) => locator.evaluate((e) => document.activeElement === e);
    const list = page.getByTestId("slow-list");
    const heading = page.locator("#dialog-form").getByRole("heading", { name: "取引先" });
    const confirm = async (name) => {
      await remove(name).click();
      await dialog(page).getByRole("button", { name: "削除する" }).click();
      await dialog(page).waitFor({ state: "detached" });
    };

    await remove("サンプル商事").click();
    await dialog(page).getByRole("button", { name: "キャンセル" }).click();
    same("フォーカスできる要素の中のボタンにも戻る", await isFocused(remove("サンプル商事")), true);

    // 行は 0.5 秒後に消える。負荷が高いと、調べる前に消えるので、フォーカスが移った先を記録しておく
    await remove("サンプル商事").click();
    await page.evaluate(() => {
      window.moves = [];
      document.addEventListener("focusin", (event) =>
        window.moves.push(event.target.getAttribute("aria-label")),
      );
    });
    await dialog(page).getByRole("button", { name: "削除する" }).click();
    await dialog(page).waitFor({ state: "detached" });
    same(
      "行が残っている間は、ボタンに戻る",
      await page.evaluate(() => window.moves.includes("サンプル商事を削除")),
      true,
    );
    await remove("サンプル商事").waitFor({ state: "detached" });
    same("あとから行が消えると、returnFocusTo に移る", await isFocused(heading), true);

    await confirm("サンプル物流");
    await remove("サンプル製作所").focus();
    await remove("サンプル物流").waitFor({ state: "detached" });
    same("ほかに移したフォーカスは動かさない", await isFocused(remove("サンプル製作所")), true);

    await confirm("サンプル製作所");
    // 何もない場所を押すと、フォーカスはボタンから離れる
    await page.locator("#dialog-form > h2").click();
    await list.locator("li").waitFor({ state: "detached" });
    same("何もない場所を押したあとも動かさない", await isFocused(heading), false);
  });

  await group("open だけで開いた Dialog を閉じたあとのフォーカス", async (page) => {
    const area = page.getByTestId("open-only");
    const input = area.getByLabel("請求書の番号");
    const opened = (name = "請求書を編集") => page.getByRole("dialog", { name, exact: true });
    const inArea = (name) => area.getByRole("button", { name, exact: true });
    const current = () =>
      page.evaluate(() =>
        document.activeElement === document.body
          ? "なし"
          : (document.activeElement.labels?.[0] ?? document.activeElement).textContent ||
            document.activeElement.ariaLabel,
      );
    const close = async (name = "完了") => {
      await opened().waitFor();
      await opened().getByRole("button", { name, exact: true }).click();
      await opened().waitFor({ state: "detached" });
      return current();
    };

    await holdFetch(page);
    await inArea("編集").click();
    same("押したボタンに戻る", await close(), "編集");
    const notified = () => area.evaluate((e) => e.dataset.focused);
    same("押したボタンの onFocus が呼ばれる", await notified(), "編集");
    await inArea("編集").click();
    same(
      "閉じるのと同時に、利用側が入力欄へ移すと、ボタンには戻さない",
      await close("番号を変更"),
      "請求書の番号",
    );
    await inArea("編集").click();
    await opened().waitFor();
    await page.keyboard.press("Escape");
    await opened().waitFor({ state: "detached" });
    same("Esc で閉じても、押したボタンに戻る", await current(), "編集");
    await input.click();
    await inArea("編集").click();
    same("入力欄にフォーカスがあっても、押したボタンに戻る", await close(), "編集");

    await inArea("操作").click();
    await page.getByRole("menuitem", { name: "メニューから編集" }).click();
    same("Menu の項目から開くと、Menu のボタンに戻る", await close(), "操作");
    await inArea("請求書の詳細").click();
    await inArea("詳細から編集").click();
    same("Popover の中のボタンから開くと、Popover のボタンに戻る", await close(), "請求書の詳細");
    await inArea("履歴").click();
    await inArea("履歴から編集").click();
    same(
      "Trigger のない Popover の中から開くと、Popover を開いたボタンに戻る",
      await close(),
      "履歴",
    );
    const select = area.getByRole("combobox", { name: "請求書の処理" });
    const option = (name) => page.getByRole("option", { name });
    await select.press("Enter");
    await option("変更なし").and(page.locator("[data-highlighted]")).waitFor();
    // 一覧には、次のフレームでフォーカスが移る
    await until(() => page.evaluate(() => document.activeElement.role), "listbox");
    await page.keyboard.press("Enter");
    await close();
    same(
      "Select の選択（キーボード）で開くと、Select に戻る",
      await select.evaluate((e) => document.activeElement === e),
      true,
    );
    await select.click();
    await option("差し戻し").click();
    await close();
    same(
      "Select の選択（クリック）で開くと、Select に戻る",
      await select.evaluate((e) => document.activeElement === e),
      true,
    );
    await page.keyboard.press("Enter");
    same("Select に戻ったあと、Enter で開く", await until(() => option("差し戻し").count(), 1), 1);
    await page.keyboard.press("Escape");
    await option("差し戻し").waitFor({ state: "hidden" });
    const combobox = area.getByRole("combobox", { name: "請求書の担当者" });
    await area.locator('[data-scope="combobox"][data-part="trigger"]').click();
    await option("佐藤 花子").click();
    await close();
    same(
      "Combobox の選択で開くと、入力欄に戻る",
      await combobox.evaluate((e) => document.activeElement === e),
      true,
    );
    await page.keyboard.press("ArrowDown");
    same("Combobox に戻ったあと、↓ で開く", await until(() => option("鈴木 一郎").count(), 1), 1);
    await page.keyboard.press("Escape");
    await option("鈴木 一郎").waitFor({ state: "hidden" });

    await inArea("承認の状況").click();
    await inArea("確認済みにする").waitFor();
    same(
      "開いている間だけ描画した Popover を開くと、中のボタンにフォーカスが移る",
      await current(),
      "確認済みにする",
    );
    await inArea("確認済みにする").click();
    await inArea("確認済みにする").waitFor({ state: "detached" });
    same(
      "開いている間だけ描画した Popover を閉じると、押したボタンに戻る",
      await current(),
      "承認の状況",
    );
    same(
      "Popover を閉じたときも、押したボタンの onFocus が呼ばれる",
      await notified(),
      "承認の状況",
    );

    for (const [title, hide] of [
      ["Esc", () => page.keyboard.press("Escape")],
      ["外側のクリック", () => page.locator("#dialog-form > h2").click()],
    ]) {
      await inArea("履歴").click();
      const popover = page.getByRole("dialog", { name: "履歴" });
      await popover.waitFor();
      await hide();
      await popover.waitFor({ state: "hidden" });
      same(
        `Trigger のない Popover を${title}で閉じると、押したボタンに戻る`,
        await until(current, "履歴"),
        "履歴",
      );
    }

    await inArea("取得してから編集").click();
    await finishFetch(page);
    same("通信のあとで開いても、押したボタンに戻る", await close(), "取得してから編集");
    await inArea("取得してから編集").click();
    await input.click();
    await finishFetch(page);
    same("待つ間に入力欄へ移ると、入力欄に戻る", await close(), "請求書の番号");
    await inArea("取得してから編集").click();
    await input.focus();
    await finishFetch(page);
    same("待つ間に画面の処理で入力欄へ移しても、入力欄に戻る", await close(), "請求書の番号");
    await inArea("取得してから編集").click();
    await page.locator("#dialog-form > h2").click();
    await finishFetch(page);
    same(
      "待つ間に何もない場所を押すと、ボタンには戻らない",
      (await close()) === "取得してから編集",
      false,
    );

    await input.click();
    await page.keyboard.press("Enter");
    same("入力欄の Enter で開くと、入力欄に戻る", await close(), "請求書の番号");
    await inArea("編集").focus();
    await page.keyboard.press("Enter");
    same("キーボードで開くと、そのボタンに戻る", await close(), "編集");

    await inArea("編集").click();
    await opened().getByRole("button", { name: "担当者を変更" }).click();
    await opened("担当者を変更").getByRole("button", { name: "決定" }).click();
    await opened("担当者を変更").waitFor({ state: "detached" });
    same("中の Dialog を閉じると、中で押したボタンに戻る", await current(), "担当者を変更");
    same("続けて外側を閉じると、最初に押したボタンに戻る", await close(), "編集");

    await inArea("取得してから編集").click();
    const pressed = await current();
    await page.getByRole("button", { name: "再計算" }).hover();
    await page.getByRole("tooltip").and(page.locator(":popover-open")).waitFor();
    same(
      "ボタンを押したあとで Tooltip を表示しても、フォーカスを動かさない",
      await current(),
      pressed,
    );

    await inArea("編集すると消える行").click();
    same("押したボタンが消えると、returnFocusTo に移る", await close(), "請求書");
  });

  // iPhone の Safari と同じく、ボタンを押しても入力欄にフォーカスが残る状態を、イベントを直接送って作る
  await group("押してもフォーカスが動かないブラウザ", async (page) => {
    const area = page.getByTestId("open-only");
    const input = area.getByLabel("請求書の番号");
    const press = (name) =>
      area.getByRole("button", { name, exact: true }).evaluate((e) => {
        e.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
        e.click();
      });
    const close = async () => {
      const opened = page.getByRole("dialog", { name: "請求書を編集", exact: true });
      await opened.waitFor();
      await page.keyboard.press("Escape");
      await opened.waitFor({ state: "detached" });
      return page.evaluate(
        () => (document.activeElement.labels?.[0] ?? document.activeElement).textContent,
      );
    };
    await holdFetch(page);
    await input.focus();
    await press("編集");
    same("押したボタンに戻る", await close(), "編集");
    await input.focus();
    await press("取得してから編集");
    await page.keyboard.press("1");
    await finishFetch(page);
    same("押したあとに入力を続けると、入力欄に戻る", await close(), "請求書の番号");
  });

  await group("閉じるアニメーション", async (page) => {
    const input = page.getByLabel("コメントの内容", { exact: true });
    await button(page, "コメントを追加").click();
    await input.fill("変更した内容");
    // アニメーションを遅くし、途中の状態を調べる
    await page.addStyleTag({
      content: "#dialog-form dialog { transition-duration: 5s !important }",
    });
    await page.keyboard.press("Escape");
    await page.locator("#dialog-form dialog[open]").waitFor({ state: "detached" });
    const shown = await page
      .locator("#dialog-form dialog")
      .first()
      .evaluate((e) => e.checkVisibility());
    const value = (await input.count()) ? await input.inputValue() : null;
    // Firefox と Safari は、閉じるアニメーションの間、Dialog を残さない
    same(
      "表示が残っている間は、入力した値も残る",
      shown ? value : "表示なし",
      engine === "chromium" ? "変更した内容" : "表示なし",
    );
    // 途中で開き直す
    await button(page, "コメントを追加").evaluate((e) => e.click());
    const reopened = async () => (await input.isVisible()) && (await input.inputValue());
    same(
      "途中で開き直しても、最初の値に戻る",
      await until(reopened, "確認しました。"),
      "確認しました。",
    );
    same(
      "途中で開き直しても、入力欄にフォーカスが移る",
      await until(() => focused(page, "コメントの内容"), true),
      true,
    );
  });

  await group(
    "動きを減らす設定",
    async (page) => {
      await button(page, "コメントを追加").click();
      await dialog(page).waitFor();
      await page.keyboard.press("Escape");
      await settle(page, 100);
      same("すぐに中身を消す", await closed(page, 0), [false, ["layer"]]);
    },
    { reducedMotion: "reduce" },
  );

  for (const width of [1280, 390]) {
    await group(
      `Toast の位置（${width}px）`,
      async (page) => {
        const gap = async () => {
          await button(page, "成功").evaluate((e) => e.click());
          const toast = page
            .locator('[data-scope="toast"][data-part="root"][data-mounted]')
            .first();
          await toast.waitFor();
          await settle(page, 500);
          return page
            .locator('[data-scope="toast"][data-part="group"]')
            .evaluate((e) => Math.round(innerHeight - e.getBoundingClientRect().bottom));
        };
        same("標準は、下端から 16px", await gap(), 16);
        await page.addStyleTag({
          content: ":root { --nav: 56px; --ui-toast-offset-bottom: calc(var(--nav) + 1rem) }",
        });
        same("使う側が指定した距離", await gap(), 72);
      },
      { viewport: { width, height: 844 } },
    );
  }
});
