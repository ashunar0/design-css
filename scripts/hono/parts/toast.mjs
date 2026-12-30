// Toast の操作
import { settle, until } from "../../lib/check.mjs";
import { compareHtml } from "../compare-html.mjs";
import { button, focused, isFocused, open, start } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon, renders }) {
  const region = (page) => page.locator('[data-scope="toast"][data-part="group"]');
  const toast = (page, text) =>
    page.locator('[data-scope="toast"][data-part="root"]').filter({ hasText: text });
  const close = (page, text) => toast(page, text).getByRole("button", { name: "通知を閉じる" });
  /** 表示中の通知。新しいものが先 */
  const titles = (page) =>
    page
      .locator('[data-scope="toast"][data-part="root"][data-state="open"] [data-part="title"]')
      .allInnerTexts();
  const call = (page, method, ...args) =>
    page.evaluate(([method, args]) => window.toaster[method](...args), [method, args]);
  /** 消えない通知を出し、表示が終わるまで待つ */
  const show = async (page, title, options) => {
    await call(page, "create", { title, duration: Infinity, ...options });
    await toast(page, title).and(page.locator("[data-mounted]")).waitFor();
    await settle(page);
  };
  /** 時間が止まっている通知。新しいものが先 */
  const paused = (page) =>
    page
      .locator(
        '[data-scope="toast"][data-part="root"][data-state="open"][data-paused] [data-part="title"]',
      )
      .allInnerTexts();
  /**
   * 時間で消える通知を出し、消える前に act で時間を止める。負荷が高いと、マウスを乗せる前に消えることがあるので、
   * 間に合わなければ、表示時間を延ばして出し直す。返すのは、止められたときの表示時間。
   * 表示の動きが終わるまで待つ。途中で乗せると、通知が動いてマウスから離れ、時間がまた進む
   */
  const hold = async (page, names, act) => {
    const expected = JSON.stringify([...names].reverse());
    const ready = async (timeout) => {
      for (const title of names)
        await toast(page, title).and(page.locator("[data-mounted]")).waitFor({ timeout });
      await settle(page);
    };
    for (const duration of [2000, 6000, 14_000]) {
      for (const title of names) await call(page, "create", { title, duration });
      const acted = await ready(duration)
        .then(() => act(duration))
        .then(
          () => true,
          (error) => {
            if (error.name !== "TimeoutError") throw error;
            return false;
          },
        );
      if (
        acted &&
        JSON.stringify(await until(() => paused(page), [...names].reverse(), 1000)) === expected
      )
        return duration;
      await page.mouse.move(5, 5);
      await call(page, "dismiss");
      await page
        .locator('[data-scope="toast"][data-part="root"]')
        .first()
        .waitFor({ state: "detached" });
    }
    throw new Error(`時間を止められない: ${names.join("、")}`);
  };
  /** 要素が作り直されていないかを確かめるための印 */
  const mark = (locator) => locator.evaluate((e) => void (e.mark = true));
  const marked = (locator) => locator.evaluate((e) => e.mark === true);
  const inDialog = (page, text) =>
    toast(page, text).evaluate((e) => e.closest("dialog")?.querySelector("h2")?.innerText ?? "外");
  /** 通知が一番手前にあり、押せるか */
  const isFront = (locator) =>
    locator.evaluate((e) => {
      const { x, y, width, height } = e.getBoundingClientRect();
      return e.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
  const same = compareHtml(engine, equal);
  const html = (page) => region(page).evaluate((e) => e.parentElement.outerHTML);

  await group("種類と名前", "Page", async (page) => {
    await region(page).waitFor({ state: "attached" });
    equal(
      "通知の一覧の名前と読み上げ方",
      await region(page).evaluate((e) =>
        [
          "role",
          "aria-label",
          "aria-live",
          "aria-atomic",
          "tabindex",
          "popover",
          "data-top-layer",
        ].map((name) => e.getAttribute(name)),
      ),
      ["region", "通知", "polite", "false", "-1", "manual", "passive"],
    );
    for (const [method, type, duration] of [
      ["create", "neutral", 5000],
      ["success", "success", 5000],
      ["error", "error", 5000],
      ["warning", "warning", 5000],
      ["info", "info", 5000],
      ["loading", "loading", Number.MAX_SAFE_INTEGER],
    ]) {
      await call(page, method, { title: method, description: "説明" });
      const root = toast(page, method);
      await root.waitFor();
      await settle(page);
      equal(
        `${method} の属性`,
        await root.evaluate((e) => [
          e.dataset.type,
          e.getAttribute("role"),
          e.style.getPropertyValue("--duration"),
          document.getElementById(e.getAttribute("aria-labelledby"))?.innerText,
          document.getElementById(e.getAttribute("aria-describedby"))?.innerText,
          e.querySelector('[data-part="icon"]').getAttribute("aria-hidden"),
        ]),
        [type, "status", `${duration}ms`, method, "説明", method === "loading" ? "true" : null],
      );
      await call(page, "remove");
      await root.waitFor({ state: "detached" });
    }
    await call(page, "create", { title: "undefined の type", type: undefined });
    await soon(
      "type に undefined を渡すと、標準になる",
      () => toast(page, "undefined の type").getAttribute("data-type"),
      "neutral",
    );
    await call(page, "remove");

    await show(page, "題名だけ", { id: "simple", closable: false });
    equal(
      "説明がなければ aria-describedby を付けない",
      await toast(page, "題名だけ").getAttribute("aria-describedby"),
      null,
    );
    equal(
      "closable が false なら、閉じるボタンを出さない",
      await toast(page, "題名だけ").getByRole("button").count(),
      0,
    );
    same("題名だけ", await html(page));
    await call(page, "remove");
    await toast(page, "題名だけ").waitFor({ state: "detached" });
    await show(page, "全部", {
      id: "full",
      description: "説明",
      type: "error",
      action: { label: "元に戻す" },
    });
    await show(page, "2 つ目", { id: "second" });
    await settle(page, 300);
    same("すべての要素", await html(page));
  });

  await group("更新と上限", "Page", async (page) => {
    await show(page, "1 回目", { id: "a", type: "success" });
    await mark(toast(page, "1 回目"));
    await call(page, "update", "a", { title: "2 回目" });
    await soon(
      "update で中身が変わる。type は残る",
      async () => [await titles(page), await toast(page, "2 回目").getAttribute("data-type")],
      [["2 回目"], "success"],
    );
    await call(page, "create", { id: "a", title: "3 回目" });
    await soon(
      "同じ id の create も、更新になる",
      async () => [await titles(page), await toast(page, "3 回目").getAttribute("data-type")],
      [["3 回目"], "success"],
    );
    await page.evaluate(() =>
      window.toaster.update("a", (current) => ({ ...current, title: `${current.title}の次` })),
    );
    await soon("関数でも更新できる", () => titles(page), ["3 回目の次"]);
    equal("要素は作り直さない", await marked(toast(page, "3 回目の次")), true);
    await page.evaluate(() =>
      window.toaster.update("a", { title: "全部", description: "説明", action: { label: "操作" } }),
    );
    await soon(
      "説明とボタンを足す",
      () =>
        toast(page, "全部")
          .innerText()
          .then((value) => value.trim().split(/\s+/)),
      ["全部", "説明", "操作"],
    );
    same("足したあとの通知", await region(page).innerHTML());
    await page.evaluate(() =>
      window.toaster.update("a", { title: undefined, description: "説明だけ", action: undefined }),
    );
    await soon(
      "題名とボタンを消す",
      () =>
        toast(page, "説明だけ")
          .innerText()
          .then((value) => value.trim()),
      "説明だけ",
    );
    same("消したあとの通知", await region(page).innerHTML());
    await call(page, "remove");

    await show(page, "A");
    await show(page, "B");
    await show(page, "C");
    // 残る通知の、外側と中のボタンの両方に印を付ける
    const kept = [toast(page, "A"), close(page, "A"), toast(page, "C"), close(page, "C")];
    await Promise.all(kept.map(mark));
    await call(page, "create", { title: "D", duration: Infinity });
    await settle(page);
    equal("3 つまで表示し、新しいものを先に並べる", await titles(page), ["C", "B", "A"]);
    const tops = await Promise.all(
      ["C", "B", "A"].map(async (name) => (await toast(page, name).boundingBox()).y),
    );
    equal("新しいものほど下に、重ならずに並ぶ", tops[0] > tops[1] && tops[1] > tops[2], true);
    await close(page, "B").click();
    await soon("1 つ閉じると、待っていたものが出る", () => titles(page), ["D", "C", "A"]);
    await toast(page, "B").waitFor({ state: "detached" });
    await settle(page, 300);
    const boxes = await Promise.all(
      ["D", "C", "A"].map(async (name) => toast(page, name).boundingBox()),
    );
    equal(
      "閉じたあとの間隔がそろう",
      [
        Math.round(boxes[0].y - boxes[1].y - boxes[1].height),
        Math.round(boxes[1].y - boxes[2].y - boxes[2].height),
      ],
      [16, 16],
    );
    equal("増減しても、ほかの通知は作り直さない", await Promise.all(kept.map(marked)), [
      true,
      true,
      true,
      true,
    ]);
    await call(page, "dismiss");
    await soon(
      "dismiss ですべて閉じる",
      () => page.locator('[data-scope="toast"][data-part="root"]').count(),
      0,
    );
  });

  await group("表示時間", "Page", async (page) => {
    await page.evaluate(() => {
      window.log = [];
      window.toaster.create({
        title: "短い",
        duration: 600,
        onStatusChange: ({ status, src }) =>
          window.log.push([status, src ?? null, performance.now()]),
      });
    });
    await soon(
      "時間が過ぎると消える",
      () => page.evaluate(() => window.log.map(([status, src]) => [status, src])),
      [
        ["visible", null],
        ["dismissing", "timer"],
        ["unmounted", null],
      ],
    );
    equal(
      "早く消えない",
      await page.evaluate(() => window.log[1][2] - window.log[0][2] >= 580),
      true,
    );

    const hovered = await hold(page, ["乗せる"], (timeout) =>
      toast(page, "乗せる").hover({ timeout }),
    );
    equal("マウスを乗せると止まる", await paused(page), ["乗せる"]);
    await page.waitForTimeout(hovered + 500);
    equal("乗せている間は消えない", await titles(page), ["乗せる"]);
    await page.mouse.move(5, 5);
    await soon("離れると消える", () => titles(page), []);

    const between = await hold(page, ["上", "下"], (timeout) =>
      toast(page, "下").hover({ timeout }),
    );
    await settle(page, 300);
    const box = await toast(page, "下").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y - 8, { steps: 4 });
    await page.waitForTimeout(between + 500);
    equal("通知の間にマウスがあるときも消えない", await titles(page), ["下", "上"]);
    await page.mouse.move(5, 5);
    await soon("外に出ると、どちらも消える", () => titles(page), []);

    const focusing = await hold(page, ["操作中"], (timeout) =>
      close(page, "操作中").focus({ timeout }),
    );
    await page.waitForTimeout(focusing + 500);
    equal("中にフォーカスがある間は消えない", await titles(page), ["操作中"]);
    await button(page, "外のボタン").focus();
    await soon("フォーカスが外れると消える", () => titles(page), []);
    equal(
      "消えても、移したフォーカスは動かない",
      await isFocused(button(page, "外のボタン")),
      true,
    );
  });

  await group("処理中から完了", "Page", async (page) => {
    const run = (duration) =>
      page.evaluate((duration) => {
        window.finals = [];
        const work = new Promise((resolve, reject) => Object.assign(window, { resolve, reject }));
        const { unwrap } = window.toaster.promise(work, {
          loading: { title: "保存しています" },
          success: (name) => ({ title: `${name}を保存しました`, duration }),
          error: (error) => ({ title: `失敗: ${error.message}`, duration }),
          finally: () => window.finals.push("終わり"),
        });
        unwrap().then(
          (value) => window.finals.push(value),
          (error) => window.finals.push(error.message),
        );
      }, duration);
    await run(2000);
    const root = page.locator('[data-scope="toast"][data-part="root"]');
    await root.and(page.locator("[data-mounted]")).waitFor();
    await mark(root);
    equal(
      "処理中は、回る印を出す",
      [await root.getAttribute("data-type"), await root.locator('[data-part="icon"] > *').count()],
      ["loading", 1],
    );
    await page.mouse.move(400, 400);
    await page.waitForTimeout(600);
    await page.evaluate(() => window.resolve("議事録"));
    await soon(
      "完了に変わる",
      async () => [
        await titles(page),
        await root.getAttribute("data-type"),
        await root.locator('[data-part="icon"] > *').count(),
      ],
      [["議事録を保存しました"], "success", 0],
    );
    equal("要素は作り直さない", await marked(root), true);
    await soon("完了の表示時間で消える", () => root.count(), 0);
    await soon(
      "呼んだ側に、結果が届く",
      () => page.evaluate(() => window.finals.toSorted()),
      ["終わり", "議事録"].toSorted(),
    );
    await run(2000);
    await root.waitFor();
    await page.evaluate(() => window.reject(new Error("通信エラー")));
    await soon(
      "失敗に変わる",
      async () => [await titles(page), await root.getAttribute("data-type")],
      [["失敗: 通信エラー"], "error"],
    );
    await soon("失敗の表示時間で消える", () => root.count(), 0);
  });

  await group("ボタンと、閉じたあとのフォーカス", "Page", async (page) => {
    const outside = button(page, "外のボタン");
    await page.evaluate(() => {
      window.undone = 0;
      window.toaster.create({
        title: "削除しました",
        duration: Infinity,
        action: { label: "元に戻す", onClick: () => window.undone++ },
      });
    });
    await toast(page, "削除しました").getByRole("button", { name: "元に戻す" }).click();
    await soon(
      "ボタンを押すと、処理をして閉じる",
      async () => [await page.evaluate(() => window.undone), await titles(page)],
      [1, []],
    );

    await show(page, "古い");
    await show(page, "新しい");
    await outside.focus();
    await page.keyboard.press("Alt+KeyT");
    await soon("Alt+T で、通知の一覧に移る", () => isFocused(region(page)), true);
    // スクリプトでフォーカスすると、Firefox はキーボードの操作とみなさない。Safari は Option を押さないとボタンに移らない
    const tab = engine === "webkit" ? "Alt+Tab" : "Tab";
    await page.keyboard.press(tab);
    await page.keyboard.press(tab);
    await soon("Tab で閉じるボタンに移る", () => isFocused(close(page, "新しい")), true);
    await page.keyboard.press("Enter");
    await soon("キーで閉じると、次の通知に移る", () => isFocused(toast(page, "古い")), true);
    await page.keyboard.press("Escape");
    await soon("Esc で閉じる", () => titles(page), []);
    await soon("最後の通知を閉じると、元のボタンに戻る", () => isFocused(outside), true);

    await show(page, "残る", { duration: 2500 });
    await show(page, "押す");
    await close(page, "押す").click();
    await soon("マウスで閉じる", () => titles(page), ["残る"]);
    await page.mouse.move(5, 5);
    await soon("残りの通知も、時間が過ぎると消える", () => titles(page), []);

    await show(page, "入力の前", { id: "typing" });
    await close(page, "入力の前").focus();
    await mark(close(page, "入力の前"));
    await show(page, "割り込み");
    equal(
      "通知が増えても、フォーカスが残る",
      [await isFocused(close(page, "入力の前")), await marked(close(page, "入力の前"))],
      [true, true],
    );
    await call(page, "update", "typing", { title: "入力の前と後" });
    await settle(page);
    equal("中身が変わっても、フォーカスが残る", await isFocused(close(page, "入力の前と後")), true);
  });

  await group("Dialog の中", "Page", async (page) => {
    await show(page, "先の通知");
    await mark(toast(page, "先の通知"));
    await mark(region(page));
    await button(page, "設定").click();
    await soon(
      "Dialog を開くと、一番手前の Dialog の中に移る",
      () => inDialog(page, "先の通知"),
      "設定",
    );
    await settle(page, 300);
    const state = async () => [
      await marked(toast(page, "先の通知")),
      await marked(region(page)),
      await region(page).evaluate((e) => e.matches(":popover-open")),
      await isFront(toast(page, "先の通知")),
    ];
    equal("要素も読み上げの範囲も作り直さず、手前に出る", await state(), [true, true, true, true]);
    await button(page, "中で知らせる").click();
    await soon("Dialog の中から出す", () => titles(page), ["中からの通知", "先の通知"]);
    await soon(
      "読み上げの対象になる",
      () =>
        toast(page, "中からの通知").evaluate((e) => [
          getComputedStyle(e).visibility,
          e.closest("[aria-live]").getAttribute("aria-label"),
        ]),
      ["visible", "通知"],
    );
    // Firefox は、出た直後の通知を押すと、背面を押したとみなして Dialog も閉じる。出てくる動きが終わるまで待つ
    await settle(page, 500);
    await close(page, "中からの通知").click();
    await soon(
      "Dialog の中で閉じられる",
      async () => [await titles(page), await open(page).count()],
      [["先の通知"], 1],
    );

    await button(page, "内側を開く").click();
    await soon("入れ子の Dialog に移る", () => inDialog(page, "先の通知"), "内側");
    await toast(page, "先の通知").focus();
    await show(page, "消す通知");
    await toast(page, "消す通知").focus();
    await page.keyboard.press("Escape");
    await soon(
      "通知の上の Esc は、通知だけを閉じる",
      async () => [await titles(page), await open(page).count()],
      [["先の通知"], 2],
    );
    await button(page, "内側のボタン").focus();
    await page.keyboard.press("Escape");
    await soon(
      "内側を閉じると、外側に戻る",
      async () => [await open(page).count(), await inDialog(page, "先の通知")],
      [1, "設定"],
    );
    await button(page, "中で知らせる").focus();
    await page.keyboard.press("Escape");
    await soon(
      "すべて閉じると、外に戻る",
      async () => [await open(page).count(), await inDialog(page, "先の通知")],
      [0, "外"],
    );
    await settle(page, 300);
    equal("戻っても、作り直さず手前に出る", await state(), [true, true, true, true]);
    equal("開いたボタンにフォーカスが戻る", await isFocused(button(page, "設定")), true);
  });

  await group("Dialog の開閉と重なる通知", "Page", async (page) => {
    await region(page).waitFor({ state: "attached" });
    await page.evaluate(() => {
      window.seen = [];
      new MutationObserver(() => {
        const value = document.querySelector('[data-scope="toast"][data-part="root"]')?.style
          .visibility;
        if (value !== undefined && window.seen.at(-1) !== value) window.seen.push(value);
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
    });
    await page.evaluate(() => {
      window.toaster.create({ title: "同時", duration: Infinity });
      [...document.querySelectorAll("button")].find((e) => e.textContent === "設定").click();
    });
    await soon(
      "開くのと同時に出した通知は、移してから見せる",
      () => page.evaluate(() => window.seen.slice(-2)),
      ["hidden", ""],
    );
    await call(page, "remove");
    await page.keyboard.press("Escape");
    await soon("閉じる", () => open(page).count(), 0);

    await show(page, "乗せたまま", { duration: 3000 });
    await toast(page, "乗せたまま").hover();
    await soon("止まっている", () => toast(page, "乗せたまま").getAttribute("data-paused"), "");
    await button(page, "設定").evaluate((e) => e.click());
    await soon("乗せたまま移す", () => inDialog(page, "乗せたまま"), "設定");
    await settle(page, 300);
    await page.mouse.move(5, 5, { steps: 3 });
    await soon("移したあとに離れると消える", () => titles(page), []);
    await page.keyboard.press("Escape");
    await soon("もう一度閉じる", () => open(page).count(), 0);

    await page.mouse.move(400, 500);
    await show(page, "操作したまま", { duration: 3000 });
    await close(page, "操作したまま").focus();
    await button(page, "設定").evaluate((e) => e.click());
    await soon("中にフォーカスがあるまま移しても消える", () => titles(page), []);
  });

  await group("親の描き直し", "Live", async (page) => {
    await show(page, "残る通知");
    await mark(toast(page, "残る通知"));
    const count = button(page, "数える");
    await count.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await soon(
      "名前が変わる",
      async () => [
        await page.locator("output").innerText(),
        await region(page).getAttribute("aria-label"),
        await toast(page, "残る通知").getByRole("button").getAttribute("aria-label"),
      ],
      ["2", "通知 2", "閉じる 2"],
    );
    equal(
      "通知は作り直さず、フォーカスも残る",
      [await marked(toast(page, "残る通知")), await focused(page)],
      [true, "数える"],
    );
    await toast(page, "残る通知").getByRole("button").click();
    await soon("描き直したあとも閉じられる", () => titles(page), []);
  });

  await group("signal のまま渡した名前", "Direct", async (page) => {
    await show(page, "残る通知");
    await mark(toast(page, "残る通知"));
    // 最初にマウスを動かすと、通知から離れたことを補う処理で一覧が 1 回描き直される。それは数えない
    await button(page, "名前を変える").hover();
    await renders("一覧の名前を変える", page, async () => {
      await button(page, "名前を変える").click();
      await soon("一覧の名前が変わる", () => region(page).getAttribute("aria-label"), "お知らせ");
    });
    await button(page, "ボタンの名前を変える").click();
    await soon(
      "閉じるボタンの名前が変わる",
      () => toast(page, "残る通知").getByRole("button").getAttribute("aria-label"),
      "消す",
    );
    equal("通知は作り直さない", await marked(toast(page, "残る通知")), true);
  });

  await group("表示する前と、外したあと", "Late", async (page) => {
    await call(page, "create", { title: "先に出した", duration: Infinity });
    equal("Toaster がなければ表示しない", await region(page).count(), 0);
    await button(page, "切り替え").click();
    await soon("あとから置いても表示する", () => titles(page), ["先に出した"]);
    await button(page, "切り替え").click();
    await soon(
      "外すと、入れ物も消える",
      async () => [
        await region(page).count(),
        await page.evaluate(
          () => [...document.body.children].filter((e) => e.style.display === "contents").length,
        ),
      ],
      [0, 0],
    );
    await button(page, "切り替え").click();
    await soon("もう一度置いても表示する", () => titles(page), ["先に出した"]);
    await toast(page, "先に出した").getByRole("button").click();
    await soon("置き直したあとも閉じられる", () => titles(page), []);
  });

  await group("題名などに渡した要素", "Page", async (page) => {
    await page.evaluate(() => window.rich());
    const root = toast(page, "要素の題名");
    await root.and(page.locator("[data-mounted]")).waitFor();
    const parts = () =>
      root.evaluate((e) =>
        ["title", "description", "action"].map(
          (part) => e.querySelector(`[data-part="${part}"]`).innerText,
        ),
      );
    equal(
      "要素を表示する",
      [await parts(), await root.locator("b, i, u").count()],
      [["要素の題名", "要素の説明回数 0", "要素のボタン"], 3],
    );
    await root.getByRole("button", { name: "回数 0" }).click();
    await soon("中の部品が、状態を変えられる", parts, [
      "要素の題名",
      "要素の説明回数 1",
      "要素のボタン",
    ]);
    await soon(
      "マウスを乗せても表示が残る",
      async () => [await root.getAttribute("data-paused"), await parts()],
      ["", ["要素の題名", "要素の説明回数 1", "要素のボタン"]],
    );
    await page.mouse.move(5, 5);
    await show(page, "次の通知");
    equal("通知が増えても、表示と状態が残る", await parts(), [
      "要素の題名",
      "要素の説明回数 1",
      "要素のボタン",
    ]);
    await root.getByRole("button", { name: "要素のボタン" }).click();
    await soon("onClick がなくても閉じる", () => titles(page), ["次の通知"]);
  });

  await group(
    "サーバーの HTML から",
    "Server",
    async (page) => {
      await page.waitForFunction(() => window.start);
      await call(page, "create", { title: "描き直す前", duration: Infinity });
      await start(page);
      await soon("描き直す前に出した通知も表示する", () => titles(page), ["描き直す前"]);
      await close(page, "描き直す前").click();
      await soon("閉じられる", () => titles(page), []);
      await page.mouse.move(5, 5);
      await call(page, "create", { title: "描き直したあと", duration: 1000 });
      await toast(page, "描き直したあと").waitFor();
      await soon("時間が過ぎると消える", () => titles(page), []);
    },
    { server: true },
  );
}
