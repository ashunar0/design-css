// Button・Field・Dialog の操作。React 版の check:dialog と check:press のうち、この 3 つに関わる項目
import { settle, until } from "../../lib/check.mjs";
import { button, focused, hold, isFocused, open } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon, renders }) {
  for (const label of ["コメント", "メモ"])
    await group(`${label}の Dialog`, "Behavior", async (page) => {
      const input = page.getByLabel(`${label}の内容`, { exact: true });
      const dialog = page.getByTestId(`${label}の Dialog`);
      const trigger = button(page, `${label}を追加`);
      const parts = () =>
        dialog.evaluate((e) => [e.open, [...e.children].map((child) => child.dataset.part)]);
      equal("開く前は、中身を描かない", await parts(), [false, ["layer"]]);
      await trigger.click();
      await soon("開くと、入力欄にフォーカスが移る", () => isFocused(input), true);
      await settle(page);
      equal("描き終わったあとも、フォーカスが残る", await isFocused(input), true);
      equal("aria-expanded が true になる", await trigger.getAttribute("aria-expanded"), "true");
      await input.fill("変更した内容");
      await dialog.getByRole("button", { name: "閉じる" }).click();
      await soon("閉じると、中身を消す", parts, [false, ["layer"]]);
      equal("開いたボタンにフォーカスが戻る", await isFocused(trigger), true);
      await trigger.click();
      await soon("開き直すと、最初の値に戻る", () => input.inputValue(), "確認しました。");
      await soon("開き直しても、入力欄にフォーカスが移る", () => isFocused(input), true);
      await dialog.getByRole("button", { name: "追加", exact: true }).click();
      await soon(
        "送信した値を受け取る",
        () => page.getByTestId(label).innerText(),
        "確認しました。",
      );
      await soon("送信すると閉じる", () => open(page).count(), 0);
      await trigger.click();
      await soon("Esc の前は開いている", () => open(page).count(), 1);
      await page.keyboard.press("Escape");
      await soon("Esc で閉じる", () => open(page).count(), 0);
    });

  await group("閉じたあとのフォーカス", "Behavior", async (page) => {
    const remove = (item) => button(page, `${item}を削除`);
    const heading = page.locator("h4");
    const confirm = async (item) => {
      await remove(item).click();
      await open(page).getByRole("button", { name: "削除する" }).click();
      await open(page).waitFor({ state: "detached" });
    };
    await remove("商事").click();
    await soon(
      "alertdialog は、閉じるボタンにフォーカスを置く",
      () => isFocused(open(page).getByRole("button", { name: "キャンセル" })),
      true,
    );
    await open(page).getByRole("button", { name: "キャンセル" }).click();
    await soon("キャンセルすると、ボタンに戻る", () => isFocused(remove("商事")), true);
    await page.evaluate(() => {
      window.moves = [];
      document.addEventListener("focusin", (event) =>
        window.moves.push(event.target.getAttribute("aria-label")),
      );
    });
    await confirm("商事");
    equal(
      "行が残っている間は、ボタンに戻る",
      await page.evaluate(() => window.moves.includes("商事を削除")),
      true,
    );
    await remove("商事").waitFor({ state: "detached" });
    await soon("あとから行が消えると、returnFocusTo に移る", () => isFocused(heading), true);
    await confirm("物流");
    await remove("製作所").focus();
    await remove("物流").waitFor({ state: "detached" });
    equal("ほかに移したフォーカスは動かさない", await isFocused(remove("製作所")), true);
  });

  await group("閉じるアニメーション", "Behavior", async (page) => {
    const input = page.getByLabel("コメントの内容", { exact: true });
    const trigger = button(page, "コメントを追加");
    await trigger.click();
    await input.fill("変更した内容");
    await settle(page);
    await page.addStyleTag({ content: "dialog { transition-duration: 5s !important }" });
    await page.keyboard.press("Escape");
    await soon("閉じ始める", () => open(page).count(), 0);
    const dialog = page.getByTestId("コメントの Dialog");
    // Firefox と Safari は、閉じるアニメーションの間、Dialog を残さない
    const shown = await dialog.evaluate((e) => e.checkVisibility());
    equal(
      "表示が残っている間は、入力した値も残る",
      shown ? await input.inputValue() : "表示なし",
      engine === "chromium" ? "変更した内容" : "表示なし",
    );
    await trigger.evaluate((e) => e.click());
    await soon(
      "途中で開き直しても、最初の値に戻る",
      async () => ((await input.count()) ? input.inputValue() : null),
      "確認しました。",
    );
    await soon("途中で開き直しても、入力欄にフォーカスが移る", () => isFocused(input), true);
  });

  await group(
    "動きを減らす設定",
    "Behavior",
    async (page) => {
      await button(page, "コメントを追加").click();
      await open(page).waitFor();
      await page.keyboard.press("Escape");
      await soon(
        "すぐに中身を消す",
        () => page.getByTestId("コメントの Dialog").evaluate((e) => [e.open, e.children.length]),
        [false, 1],
      );
    },
    { reducedMotion: "reduce" },
  );

  const counts = async (page) => JSON.parse(await page.getByTestId("counts").innerText());
  await group("長押し", "Behavior", async (page) => {
    await button(page, "計算する").focus();
    await hold(page);
    await page.getByRole("link", { name: "リンクの形のボタン" }).focus();
    await hold(page);
    await button(page, "長押しで送信").focus();
    await hold(page);
    await button(page, "処理中のボタン").focus();
    await hold(page);
    await button(page, "処理中のボタン").click({ force: true });
    await soon("それぞれ 1 回だけ実行し、処理中のボタンは実行しない", () => counts(page), {
      計算: 1,
      リンク: 1,
      送信: 1,
    });
    const note = page.getByLabel("長押しの備考");
    await note.focus();
    await hold(page);
    equal("文字の入力欄では、押し続けた分だけ改行する", await note.inputValue(), "\n".repeat(6));
  });
  await group("長押しと Dialog", "Behavior", async (page) => {
    const trigger = button(page, "実行の確認");
    await trigger.focus();
    await hold(page);
    equal(
      "開いた先の素のボタンを実行しない",
      [await open(page).count(), await counts(page)],
      [1, {}],
    );
    await open(page).getByRole("button", { name: "閉じて戻る" }).focus();
    await hold(page);
    equal(
      "閉じるボタンの長押しで、開き直さない",
      [await open(page).count(), await isFocused(trigger)],
      [0, true],
    );
    await button(page, "名前の入力").focus();
    await hold(page);
    equal(
      "開いた先の入力欄で、送信しない",
      [await open(page).count(), await counts(page)],
      [1, {}],
    );
    await page.keyboard.press("Enter");
    await soon("離してから押すと、送信する", () => counts(page), { "Dialog の送信": 1 });
    await page.keyboard.press("Escape");
    await soon("Esc で閉じる", () => open(page).count(), 0);
    await button(page, "商事を削除").focus();
    await hold(page, 7);
    equal("確認の Dialog が、開閉を繰り返さない", await open(page).count(), 1);
  });
  await group("ダブルクリック", "Behavior", async (page) => {
    const trigger = button(page, "実行の確認");
    // 開いた Dialog がボタンに重ならない位置にする
    await trigger.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().top - 60));
    const { x, y } = await trigger.boundingBox();
    await page.evaluate(() => {
      window.presses = [];
      window.addEventListener("pointerdown", (event) => window.presses.push(event.timeStamp), true);
    });
    // 負荷が高いと、2 回目のクリックが遅れて、ダブルクリックの間隔（500ms）を過ぎることがある。その場合はやり直す
    for (let attempt = 0; attempt < 8; attempt++) {
      await page.mouse.dblclick(x + 10, y + 10);
      await settle(page);
      const [first, second] = await page.evaluate(() => window.presses.splice(0));
      if (second - first < 480) break;
      await page.keyboard.press("Escape");
      await until(() => open(page).count(), 0);
    }
    equal("開いたままにする", await open(page).count(), 1);
    // ダブルクリックとみなす 500ms が過ぎてから背面を押す
    await page.waitForTimeout(550);
    await page.mouse.click(x + 10, y + 10);
    await soon("あとから背面を押すと閉じる", () => open(page).count(), 0);
  });

  await group("値で開閉する Dialog", "Controlled", async (page) => {
    const trigger = button(page, "値で開く");
    const dialog = page.getByRole("dialog", { name: "値で開閉する Dialog" });
    await trigger.click();
    await soon("モーダルで開く", () => dialog.evaluate((e) => e.matches(":modal")), true);
    const input = dialog.getByLabel("件名");
    const describes = () =>
      input.evaluate((e) =>
        (e.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((id) => document.getElementById(id)?.textContent),
      );
    await soon("補足文だけを説明にする", describes, ["補足"]);
    await dialog.getByRole("button", { name: "確認する" }).click();
    await soon("エラーを表示し、説明に加える", describes, ["件名を入力してください", "補足"]);
    equal("aria-invalid が付く", await input.getAttribute("aria-invalid"), "true");
    equal(
      "表示を切り替えても、モーダルのまま",
      await dialog.evaluate((e) => e.matches(":modal")),
      true,
    );
    await input.click();
    await page.keyboard.type("abcd", { delay: 20 });
    await soon("続けて入力できる", async () => [await input.inputValue(), await isFocused(input)], [
      "abcd",
      true,
    ]);
    await dialog.getByRole("button", { name: "確認する" }).click();
    await soon("エラーが消える", describes, ["補足"]);
    equal("aria-invalid がなくなる", await input.getAttribute("aria-invalid"), null);
    await dialog.getByText("件名", { exact: true }).click();
    await soon("ラベルを押すと、入力欄にフォーカスが移る", () => isFocused(input), true);
    await dialog.getByRole("button", { name: "内側を開く" }).click();
    const inner = page.getByRole("dialog", { name: "内側の Dialog" });
    await inner.waitFor();
    await page.keyboard.press("Escape");
    await soon(
      "Esc で、内側だけを閉じる",
      async () => [await inner.count(), await dialog.count()],
      [0, 1],
    );
    await page.keyboard.press("Escape");
    await soon("もう一度 Esc で、外側も閉じる", () => dialog.count(), 0);
    // Safari は、クリックしたボタンにフォーカスを置かない。Dialog.Trigger でないボタンには戻らない
    await soon("開いたボタンにフォーカスが戻る", () => isFocused(trigger), true);
  });

  await group("後ろに要素が続く Dialog", "Siblings", async (page) => {
    await button(page, "並びの中で開く").click();
    const dialog = page.getByRole("dialog", { name: "並びの中の Dialog" });
    const input = dialog.getByRole("textbox");
    await dialog.waitFor();
    await page.evaluate(() => {
      window.moved = 0;
      new MutationObserver(
        (records) => (window.moved += records.filter((record) => record.addedNodes.length).length),
      ).observe(document.querySelector("main"), { childList: true });
    });
    await input.click();
    await page.keyboard.type("abcd", { delay: 20 });
    await soon(
      "入力するたびに描き直しても、モーダルとフォーカスが残る",
      async () => [
        await input.inputValue(),
        await isFocused(input),
        await dialog.evaluate((e) => e.matches(":modal")),
      ],
      ["abcd", true, true],
    );
    equal("要素を入れ直さない", await page.evaluate(() => window.moved), 0);
  });

  await group("変更を断る", "Controlled", async (page) => {
    const dialog = page.getByRole("dialog", { name: "閉じるのを断る Dialog" });
    await dialog.waitFor();
    await dialog.getByRole("button", { name: "断られる" }).click();
    await soon("閉じる操作を受け取る", () => page.getByTestId("refused").innerText(), "1");
    await settle(page);
    equal("断ると、開いたままになる", await dialog.count(), 1);
    const input = page.getByLabel("変更を断る入力欄");
    await input.click();
    await page.keyboard.press("End");
    await page.keyboard.type("d");
    await soon("入力を断ると、元の文字に戻る", () => input.inputValue(), "abc");
  });

  await group("signal をそのまま渡す", "Direct", async (page) => {
    const dialog = (name) => page.getByRole("dialog", { name, exact: true });
    const trigger = page.locator('[aria-haspopup="dialog"]');
    const state = async () => [
      await dialog("詳細").count(),
      await trigger.getAttribute("aria-expanded"),
    ];
    await renders("外から開いて Esc で閉じる", page, async () => {
      await button(page, "外から開く").click();
      await soon("外から開く", state, [1, "true"]);
      await dialog("詳細").getByLabel("メモ").fill("入力");
      await page.keyboard.press("Escape");
      await soon(
        "Esc で閉じ、押したボタンにフォーカスが戻る",
        async () => [...(await state()), await focused(page)],
        [0, "false", "外から開く"],
      );
    });
    await renders("Trigger で開いて × で閉じる", page, async () => {
      await button(page, "詳細を表示").click();
      await soon(
        "Trigger で開き、入力した内容が残る",
        async () => [...(await state()), await dialog("詳細").getByLabel("メモ").inputValue()],
        [1, "true", "入力"],
      );
      await dialog("詳細").getByRole("button", { name: "閉じる" }).click();
      await soon(
        "× で閉じ、Trigger にフォーカスが戻る",
        async () => [...(await state()), await focused(page)],
        [0, "false", "詳細を表示"],
      );
    });

    const locked = async () => [
      await page.getByTestId("locked").innerText(),
      await dialog("送信中").count(),
    ];
    await button(page, "送信").click();
    await soon("断る Dialog を開く", locked, ["0", 1]);
    await page.keyboard.press("Escape");
    await soon("閉じるのを断る", locked, ["1", 1]);
    await button(page, "ブラウザが閉じる").click();
    await soon("ブラウザが閉じても、断ると開き直す", locked, ["2", 1]);
    await button(page, "中断").click();
    await soon("値を変えると閉じる", locked, ["2", 0]);

    for (const time of ["1 回目", "2 回目"]) {
      await button(page, "下書きを作成").click();
      const subject = dialog("下書き").getByLabel("件名");
      await soon(
        `${time}: 中身を描いてから開き、入力欄にフォーカスが移る`,
        async () => [
          await subject.inputValue(),
          await isFocused(subject),
          await dialog("下書き").getByRole("button").innerText(),
        ],
        ["", true, "破棄"],
      );
      await subject.fill("請求");
      await dialog("下書き").getByRole("button").click();
      await soon(`${time}: 閉じると、中身を消す`, () => page.getByLabel("件名").count(), 0);
    }
  });
}
