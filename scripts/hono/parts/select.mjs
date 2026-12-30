// Select の操作
import { pressComposingEnter, settle, slowFrames } from "../../lib/check.mjs";
import { difference } from "../html.mjs";
import { button, focused, hold, isFocused, open, start } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  const select = (page, name) => page.getByRole("combobox", { name, exact: true });
  const option = (page, name) => page.getByRole("option", { name, exact: true });
  /** 表示、開閉、強調している項目 */
  const state = async (page, name) => [
    await select(page, name).innerText(),
    await select(page, name).getAttribute("aria-expanded"),
    await page
      .locator('[role="option"][data-highlighted]')
      .filter({ visible: true })
      .allInnerTexts(),
  ];
  const text = (page, id) => page.getByTestId(id).innerText();
  const press = async (page, ...keys) => {
    for (const key of keys) await page.keyboard.press(key);
  };
  const values = (page) =>
    page
      .locator("form")
      .evaluate((e) => new URLSearchParams(new FormData(e)).toString())
      .then(decodeURIComponent);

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
    const field = select(page, "果物");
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
    equal("Select.Label が名前になる", await select(page, "ラベル").count(), 1);
    equal(
      "無効と読み取り専用",
      await Promise.all(["無効", "無効な欄"].map((name) => select(page, name).isDisabled())),
      [true, true],
    );
    await page.getByText("果物", { exact: true }).click();
    await soon(
      "ラベルを押すと、フォーカスだけを移す",
      async () => [await isFocused(field), await field.getAttribute("aria-expanded")],
      [true, "false"],
    );
    for (const name of ["読み取り専用", "変更できない欄"]) {
      await select(page, name).click();
      await press(page, "ArrowDown", "ArrowRight");
      await settle(page);
      equal(`${name}は、開かず、値も変わらない`, (await state(page, name)).slice(1), ["false", []]);
    }
    await page.getByText("ラベル", { exact: true }).click();
    await soon("Select.Label を押しても同じ", () => isFocused(select(page, "ラベル")), true);
  });

  const operate = async (page) => {
    await select(page, "任せる").click();
    await soon("クリックで開く。強調はない", () => state(page, "任せる"), ["未選択", "true", []]);
    await soon("一覧にフォーカスが移る", () => isFocused(page.getByRole("listbox")), true);
    await option(page, "みかん").click();
    await soon("項目を押すと選択して閉じる", () => state(page, "任せる"), ["みかん", "false", []]);
    await soon("選択欄にフォーカスが戻る", () => isFocused(select(page, "任せる")), true);
    equal("開閉の通知は 1 回ずつ", await text(page, "log"), "開閉");
    await select(page, "任せる").click();
    await soon("開き直すと、選択中の項目を強調する", () => state(page, "任せる"), [
      "みかん",
      "true",
      ["みかん"],
    ]);
    await select(page, "任せる").click();
    await soon("もう一度押すと閉じる", () => state(page, "任せる"), ["みかん", "false", []]);
    await select(page, "値を持つ").click();
    await option(page, "もも").click();
    await soon(
      "使う側の値が変わる",
      async () => [await text(page, "held"), ...(await state(page, "値を持つ"))],
      ["peach", "もも", "false", []],
    );
  };
  await group("マウス", "Form", async (page) => {
    await operate(page);
    await select(page, "値を持つ").click();
    // 位置が決まるまでの 1 フレームは、画面の外にある。force を付けると、決まるのを待たずに押す
    await soon(
      "一覧の位置が決まる",
      async () => (await option(page, "ぶどう").boundingBox())?.y > 0,
      true,
    );
    await option(page, "ぶどう").click({ force: true });
    await settle(page);
    equal(
      "無効な項目を押しても、選択せず、閉じない",
      [await text(page, "held"), await select(page, "値を持つ").getAttribute("aria-expanded")],
      ["peach", "true"],
    );
    await option(page, "りんご").hover();
    await soon("乗せた項目を強調する", () => state(page, "値を持つ"), ["もも", "true", ["りんご"]]);
    await page.mouse.click(5, 5);
    await soon("外側を押すと閉じる", () => state(page, "値を持つ"), ["もも", "false", []]);
    await button(page, "ももにする").click();
    await page.getByRole("button", { name: "選択を解除" }).click();
    await soon(
      "解除すると未選択になり、選択欄にフォーカスが移る",
      async () => [...(await state(page, "任せる")), await isFocused(select(page, "任せる"))],
      ["未選択", "false", [], true],
    );
    equal("解除ボタンが消える", await page.getByRole("button", { name: "選択を解除" }).count(), 0);
    await select(page, "断る").click();
    await option(page, "もも").click();
    await soon(
      "変更を断ると、通知だけを受け取り、表示は変わらない",
      async () => [await text(page, "calls"), ...(await state(page, "断る"))],
      ["1", "りんご", "false", []],
    );
    await select(page, "断る").click();
    await option(page, "みかん").click();
    await soon(
      "断ったあとも通知を受け取る",
      async () => [await text(page, "calls"), ...(await state(page, "断る"))],
      ["2", "りんご", "false", []],
    );
  });

  await group("キーボード", "Form", async (page) => {
    const name = "任せる";
    await select(page, name).focus();
    await press(page, "ArrowDown");
    await soon("↓ で開き、最初の項目を強調する", () => state(page, name), [
      "未選択",
      "true",
      ["りんご"],
    ]);
    for (const [key, expected] of [
      ["ArrowDown", "みかん"],
      ["ArrowDown", "もも"],
      ["End", "Blueberry"],
      ["ArrowDown", "Blueberry"],
      ["Home", "りんご"],
      ["ArrowUp", "りんご"],
    ]) {
      await press(page, key);
      await soon(`${key} で ${expected} を強調する`, () => state(page, name), [
        "未選択",
        "true",
        [expected],
      ]);
    }
    // 350ms 以内に続けて押した文字は、つなげて検索される。PC が遅くても間に合うように、画面の中で続けて出す
    await page.getByRole("listbox").evaluate((e) => {
      for (const key of ["b", "l"])
        e.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
    await soon("b、l と続けて押すと、Blueberry を強調する", () => state(page, name), [
      "未選択",
      "true",
      ["Blueberry"],
    ]);
    await press(page, "Enter");
    await soon("Enter で選択する", () => state(page, name), ["Blueberry", "false", []]);
    await soon("選択欄にフォーカスが戻る", () => isFocused(select(page, name)), true);
    await press(page, "ArrowLeft");
    await soon("← で、開かずに前の項目にする", () => state(page, name), ["Banana", "false", []]);
    await press(page, "ArrowRight");
    await soon("→ で次の項目にする", () => state(page, name), ["Blueberry", "false", []]);
    await press(page, "Home");
    await soon("Home で最初の項目にする", () => state(page, name), ["りんご", "false", []]);
    // 続けて押した文字は、つなげて検索される。Zag.js がつなげる時間（350ms）が過ぎるのを待つ
    await page.waitForTimeout(500);
    await press(page, "b");
    await soon("閉じたまま、文字で選択する", () => state(page, name), ["Banana", "false", []]);
    await press(page, "Enter");
    await soon("Enter で開き、選択中の項目を強調する", () => state(page, name), [
      "Banana",
      "true",
      ["Banana"],
    ]);
    await press(page, "Escape");
    await soon(
      "Esc で閉じ、値は変わらない",
      async () => [...(await state(page, name)), await isFocused(select(page, name))],
      ["Banana", "false", [], true],
    );
    await press(page, "ArrowUp", "ArrowUp");
    await soon("↑ で開いて、続けて動く", () => state(page, name), ["Banana", "true", ["もも"]]);
    await press(page, "Escape");
    await soon(
      "閉じる",
      async () => [...(await state(page, name)), await isFocused(select(page, name))],
      ["Banana", "false", [], true],
    );
    const other = "最初の値";
    await select(page, other).focus();
    await press(page, "Space");
    await soon("Space でも開く", () => state(page, other), ["みかん", "true", ["みかん"]]);
    await press(page, "Home", "Space");
    await soon("Space で選択する", () => state(page, other), ["りんご", "false", []]);
  });

  await group("開いた直後のキー", "Form", async (page) => {
    // 次のフレームを遅らせて、Zag.js がフォーカスを移す前に、次のキーを押す
    for (const [name, keys, expected] of [
      ["任せる", ["ArrowDown", "Enter"], "りんご"],
      ["値を持つ", ["Enter", "ArrowDown", "Enter"], "みかん"],
    ]) {
      await select(page, name).focus();
      await slowFrames(page, 500);
      await press(page, ...keys);
      await slowFrames(page, 0);
      await settle(page, 700);
      equal(`${keys.join("、")} で選択する`, await state(page, name), [expected, "false", []]);
    }
    await select(page, "最初の値").focus();
    await hold(page);
    equal("Enter の長押しでは、開いたままにして選択しない", await state(page, "最初の値"), [
      "みかん",
      "true",
      ["みかん"],
    ]);
    await press(page, "ArrowDown");
    await soon("離したあとは動く", () => state(page, "最初の値"), ["みかん", "true", ["もも"]]);
    await hold(page);
    equal("項目の長押しでは、選択して閉じ、開き直さない", await state(page, "最初の値"), [
      "もも",
      "false",
      [],
    ]);
    await pressComposingEnter(select(page, "最初の値"));
    equal("変換を確定する Enter のあと、送信しない", await text(page, "sent"), "");
  });

  await group("複数選択", "Form", async (page) => {
    equal("最初の表示", (await state(page, "複数"))[0], "もも, りんご");
    await select(page, "複数").click();
    await option(page, "みかん").click();
    await soon("選択しても閉じない", async () => (await state(page, "複数")).slice(0, 2), [
      "もも, りんご, みかん",
      "true",
    ]);
    await option(page, "もも").click();
    await soon("もう一度押すと外れる", async () => (await state(page, "複数")).slice(0, 2), [
      "りんご, みかん",
      "true",
    ]);
    await press(page, "Escape");
    await soon("閉じる", async () => (await state(page, "複数"))[1], "false");
    equal(
      "すべて送信する",
      await values(page),
      "initial=orange&refused=apple&many=apple&many=orange",
    );
  });

  await group("送信とリセット", "Form", async (page) => {
    const all = async () => [
      await values(page),
      ...(await Promise.all(
        ["任せる", "最初の値", "値を持つ", "断る", "複数"].map((name) =>
          select(page, name).innerText(),
        ),
      )),
    ];
    const first = [
      "initial=orange&refused=apple&many=apple&many=peach",
      "未選択",
      "みかん",
      "未選択",
      "りんご",
      "もも, りんご",
    ];
    await soon("最初の値", all, first);
    for (const [name, item] of [
      ["任せる", "りんご"],
      ["最初の値", "Banana"],
      ["値を持つ", "もも"],
    ]) {
      await select(page, name).click();
      await option(page, item).click();
      await soon(`${name}で${item}を選択する`, () => select(page, name).innerText(), item);
    }
    await button(page, "送信").click();
    await soon(
      "選択した値を送信する",
      () => text(page, "sent"),
      "own=apple&initial=banana&held=peach&refused=apple&many=apple&many=peach",
    );
    await page.getByRole("button", { name: /描き直し/ }).click();
    await settle(page);
    const chosen = [
      "own=apple&initial=banana&held=peach&refused=apple&many=apple&many=peach",
      "りんご",
      "Banana",
      "もも",
      "りんご",
      "もも, りんご",
    ];
    equal("描き直しても同じ", await all(), chosen);
    await button(page, "リセット").click();
    await settle(page);
    equal("リセットのあと", await all(), [
      "initial=orange&held=peach&refused=apple&many=apple&many=peach",
      "未選択",
      "みかん",
      "もも",
      "りんご",
      "もも, りんご",
    ]);
    await select(page, "任せる").click();
    await option(page, "もも").click();
    await soon(
      "リセットのあとも選択できる",
      async () => [(await values(page)).split("&")[0], await select(page, "任せる").innerText()],
      ["own=peach", "もも"],
    );
  });

  await group("描き直しと選択肢の増減", "Items", async (page) => {
    const choose = async (item) => {
      await select(page, "増減").click();
      await option(page, item).click();
      await soon(
        `${item}を選択する`,
        async () => [
          (await state(page, "増減")).slice(0, 2),
          (await values(page)).includes(`city=${item}`),
        ],
        [[item, "false"], true],
      );
    };
    equal("選択肢が届く前", await select(page, "あとから届く").innerText(), "");
    await choose("大阪");
    await button(page, "増やす").click();
    await soon(
      "増やしても、選択は変わらない",
      async () => [
        await select(page, "増減").innerText(),
        await select(page, "あとから届く").innerText(),
      ],
      ["大阪", "福岡"],
    );
    equal("送信する値も、表示と同じ", await values(page), "city=大阪&late=福岡");
    await choose("札幌");
    await choose("福岡");
    await choose("大阪");
    await button(page, "減らす").click();
    await soon(
      "減らしても、残った項目は選択中のまま",
      async () => [await select(page, "増減").innerText(), (await values(page)).split("&")[0]],
      ["大阪", "city=大阪"],
    );
    await button(page, "増やす").click();
    await select(page, "増減").focus();
    await press(page, "Enter", "ArrowUp", "Enter");
    await soon("増やし直して、キーで選択する", () => state(page, "増減"), ["東京", "false", []]);
    await button(page, "なくす").click();
    await settle(page);
    await select(page, "増減").click();
    await soon("空でも開く", async () => (await state(page, "増減"))[1], "true");
    await press(page, "Escape");
    await soon("空でも閉じる", async () => (await state(page, "増減"))[1], "false");
    await button(page, "増やす").click();
    await choose("名古屋");
  });

  await group("描き直しの繰り返し", "Form", async (page) => {
    for (const [index, item] of ["りんご", "もも", "みかん"].entries()) {
      await page.getByRole("button", { name: /描き直し/ }).click();
      await select(page, "任せる").focus();
      await press(page, "Enter");
      await option(page, item).click();
      await soon(`${index + 1} 回目の選択`, () => state(page, "任せる"), [item, "false", []]);
      await button(page, "ももにする").click();
      await soon("外から変えた値を表示する", () => select(page, "値を持つ").innerText(), "もも");
      equal("送信する値も同じ", (await values(page)).includes("held=peach"), true);
    }
  });

  await group("Field と Dialog", "Places", async (page) => {
    await select(page, "配送先").click();
    await option(page, "大阪").click();
    await soon(
      "選択でエラーに変わり、フォーカスが残る",
      async () => [
        await select(page, "配送先").getAttribute("aria-invalid"),
        await isFocused(select(page, "配送先")),
        await page.getByText("大阪には配送できません").isVisible(),
      ],
      ["true", true, true],
    );
    await press(page, "Enter", "ArrowUp", "Enter");
    await soon(
      "続けて選択すると、エラーが消える",
      async () => [
        ...(await state(page, "配送先")),
        await select(page, "配送先").getAttribute("aria-invalid"),
      ],
      ["東京", "false", [], "false"],
    );

    await button(page, "Dialog を開く").click();
    await select(page, "中").click();
    await option(page, "大阪").click();
    await soon(
      "Dialog の中で選択する",
      async () => [...(await state(page, "中")), await isFocused(select(page, "中"))],
      ["大阪", "false", [], true],
    );
    await press(page, "Enter");
    await soon("Dialog の中で開く", async () => (await state(page, "中"))[1], "true");
    // 位置が決まるまでの 1 フレームは、画面の外にある
    await soon(
      "Dialog の上に表示する",
      () =>
        page.getByRole("listbox").evaluate((e) => {
          const { left, top } = e.getBoundingClientRect();
          return e.contains(document.elementFromPoint(left + 10, top + 10));
        }),
      true,
    );
    await press(page, "Escape");
    await soon(
      "Esc は一覧だけを閉じる",
      async () => [await open(page).count(), (await state(page, "中"))[1]],
      [1, "false"],
    );
    await press(page, "Escape");
    await soon("もう一度 Esc で Dialog を閉じる", () => open(page).count(), 0);

    for (const count of [1, 2]) {
      await button(page, "描いて開く").click();
      await select(page, "一時").click();
      await option(page, "東京").click();
      await soon(`${count} 回目: 描いた Dialog の中で選択する`, () => state(page, "一時"), [
        "東京",
        "false",
        [],
      ]);
      await press(page, "Escape");
      await soon(
        "閉じると消える",
        () => page.locator("dialog").filter({ hasText: "一時的" }).count(),
        0,
      );
      await select(page, "後ろ").focus();
      await press(page, "ArrowDown");
      await soon(
        "閉じたあとも、後ろの Select がキーに反応する",
        async () => (await state(page, "後ろ"))[1],
        "true",
      );
      await press(page, "Escape");
      await soon("閉じる", async () => (await state(page, "後ろ"))[1], "false");
    }
  });

  await group("選択して Dialog を開く", "Places", async (page) => {
    const run = async (title, choose) => {
      await choose();
      await soon(`${title}: Dialog が開く`, () => open(page).count(), 1);
      await settle(page);
      await soon("Dialog の中にフォーカスが移る", () => focused(page), "やめる");
      await button(page, "やめる").click();
      await soon("Dialog が閉じる", () => open(page).count(), 0);
      await settle(page);
      equal("閉じたあとのフォーカス", await isFocused(select(page, "操作")), true);
    };
    await run("クリック", async () => {
      await select(page, "操作").click();
      await option(page, "編集").click();
    });
    await run("キーボード", async () => {
      await select(page, "操作").focus();
      await press(page, "Enter", "ArrowDown", "Enter");
    });
    await press(page, "Enter");
    await soon("続けて開く", async () => (await state(page, "操作"))[1], "true");
  });

  await group("位置とスクロール", "Layers", async (page) => {
    const box = (name) =>
      select(page, name).evaluate((e) => {
        const content = document
          .getElementById(e.getAttribute("aria-controls"))
          .getBoundingClientRect();
        const trigger = e.closest('[data-part="control"]').getBoundingClientRect();
        return [
          Math.abs(content.left - trigger.left) <= 1,
          content.top >= trigger.bottom && content.top - trigger.bottom < 16,
          content.width >= trigger.width - 1,
        ];
      });
    const list = page.getByRole("listbox");
    const isVisible = (name) =>
      option(page, name).evaluate((e) => {
        const [item, list] = [e, e.closest('[role="listbox"]')].map((e) =>
          e.getBoundingClientRect(),
        );
        return item.top >= list.top - 1 && item.bottom <= list.bottom + 1;
      });
    for (const count of [1, 2]) {
      await select(page, "長い一覧").focus();
      await press(page, "Enter");
      await soon(`${count} 回目: 選択欄の下に、左をそろえて開く`, () => box("長い一覧"), [
        true,
        true,
        true,
      ]);
      await press(page, "End");
      await soon(
        "最後の項目までスクロールする",
        async () => [(await state(page, "長い一覧"))[2], await isVisible("項目 60")],
        [["項目 60"], true],
      );
      equal("動かしても、位置は変わらない", await box("長い一覧"), [true, true, true]);
      await press(page, "Enter");
      await soon(
        "選択する",
        async () => [...(await state(page, "長い一覧")), await isFocused(select(page, "長い一覧"))],
        ["項目 60", "false", [], true],
      );
    }
    await press(page, "Enter");
    await soon(
      "開き直すと、選択中の項目が見える",
      async () => (await list.count()) === 1 && isVisible("項目 60"),
      true,
    );
    await press(page, "Escape");
    await soon(
      "閉じる",
      async () => [(await state(page, "長い一覧"))[1], await isFocused(select(page, "長い一覧"))],
      ["false", true],
    );

    const drawn = (name) =>
      select(page, name).evaluate(
        (e) => document.getElementById(e.getAttribute("aria-controls")) !== null,
      );
    const both = async () => [await drawn("閉じると消す"), await drawn("初めて開くまで描かない")];
    equal("開くまで描かない", await both(), [false, false]);
    for (const name of ["閉じると消す", "初めて開くまで描かない", "閉じると消す"]) {
      await select(page, name).focus();
      await press(page, "ArrowDown");
      await soon(
        `${name}: 開いて強調する`,
        async () => [...(await state(page, name)), await isFocused(list)].slice(1),
        ["true", ["りんご"], true],
      );
      await soon("位置", () => box(name), [true, true, true]);
      await press(page, "Enter");
      await soon("選択する", () => state(page, name), ["りんご", "false", []]);
      await soon("選択欄にフォーカスが戻る", () => isFocused(select(page, name)), true);
    }
    await soon("unmountOnExit では消え、lazyMount だけなら残る", both, [false, true]);
  });

  await group(
    "サーバーで描いたあと",
    "Form",
    async (page) => {
      equal(
        "動く前に送信する値",
        await values(page),
        "own=&initial=orange&held=&refused=apple&many=apple&many=peach",
      );
      await start(page);
      await operate(page);
      await soon(
        "送信する値",
        () => values(page),
        "own=orange&initial=orange&held=peach&refused=apple&many=apple&many=peach",
      );
    },
    { server: true },
  );

  await group("form の action", "Action", async (page) => {
    await select(page, "任せる").click();
    await option(page, "大阪").click();
    await soon("選択する", () => select(page, "任せる").innerText(), "大阪");
    for (const count of ["1", "2"]) {
      await button(page, "送信").click();
      await soon("送信が終わる", () => text(page, "count"), count);
      await settle(page);
      equal(
        "選択した値を残す",
        [await select(page, "任せる").innerText(), await values(page)],
        ["大阪", "own=大阪"],
      );
    }
  });
}
