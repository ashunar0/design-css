// Popover の操作。React 版の check:press・check:parts・check:dialog のうち、Popover に関わる項目
import { settle } from "../../lib/check.mjs";
import { button, focused, hold, isFocused, open } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon, renders }) {
  // Mac の Safari は、標準では Tab でボタンに移動しない。Playwright の WebKit も同じ
  const tab = engine === "webkit" ? "Alt+Tab" : "Tab";
  const popover = (page, name) => page.getByRole("dialog", { name, exact: true });
  const isOpen = (page, name) => popover(page, name).count();
  const log = (page) => page.getByTestId("log").innerText();

  await group("開閉とフォーカス", "Behavior", async (page) => {
    const trigger = button(page, "条件の表示");
    await trigger.click();
    await soon("開くと、中の最初のボタンにフォーカスが移る", () => focused(page), "条件を実行");
    await soon("aria-expanded が true になる", () => trigger.getAttribute("aria-expanded"), "true");
    await settle(page, 250);
    const [a, b] = [await trigger.boundingBox(), await popover(page, "条件").boundingBox()];
    equal(
      "ボタンの下に、左端をそろえて表示する",
      [Math.abs(a.x - b.x) <= 1, Math.round(b.y - a.y - a.height)],
      [true, 8],
    );
    await page.keyboard.press("Escape");
    await soon(
      "Esc で閉じると、ボタンに戻る",
      async () => [await isOpen(page, "条件"), await focused(page)],
      [0, "条件の表示"],
    );
    await soon(
      "aria-expanded が false になる",
      () => trigger.getAttribute("aria-expanded"),
      "false",
    );
    await trigger.click();
    await soon("もう一度開く", () => isOpen(page, "条件"), 1);
    await trigger.click();
    await soon("開いたままボタンを押すと、閉じる", () => isOpen(page, "条件"), 0);
    await settle(page);
    equal("閉じたあと、開き直さない", await isOpen(page, "条件"), 0);
    await trigger.click();
    await popover(page, "条件").getByRole("button", { name: "適用" }).click();
    await soon(
      "中の閉じるボタンで閉じ、ボタンに戻る",
      async () => [await isOpen(page, "条件"), await focused(page)],
      [0, "条件の表示"],
    );
    await trigger.click();
    await soon("外側を押す前は開いている", () => isOpen(page, "条件"), 1);
    await page.mouse.click(1200, 850);
    await soon(
      "外側を押して閉じても、ボタンに戻る",
      async () => [await isOpen(page, "条件"), await focused(page)],
      [0, "条件の表示"],
    );
  });

  await group("フォーカスの移動", "Behavior", async (page) => {
    await button(page, "条件の表示").click();
    await soon("開く", () => focused(page), "条件を実行");
    await button(page, "記録を消す").evaluate((e) => e.click());
    await soon("記録を消す", () => log(page), "");
    await page.getByLabel("条件の名前").focus();
    await soon(
      "中の要素の間で移っても、Content の onBlur が 1 回呼ばれ、閉じない",
      async () => [await log(page), await isOpen(page, "条件")],
      ["中の onBlur", 1],
    );
    await page.keyboard.press(tab);
    await page.keyboard.press(tab);
    await soon(
      "Tab で外へ移ると閉じ、移った先にフォーカスが残る",
      async () => [await isOpen(page, "条件"), await focused(page)],
      [0, "次のボタン"],
    );
    await settle(page);
    equal("閉じたあとも、フォーカスを戻さない", await focused(page), "次のボタン");
    await button(page, "記録を消す").evaluate((e) => e.click());
    await button(page, "条件の表示").focus();
    await button(page, "次のボタン").focus();
    await soon("ボタンに渡した onBlur が、1 回だけ呼ばれる", () => log(page), "ボタンの onBlur");
  });

  await group("長押し", "Behavior", async (page) => {
    await button(page, "条件の表示").focus();
    await button(page, "記録を消す").evaluate((e) => e.click());
    await hold(page);
    equal(
      "開いた先のボタンを実行しない",
      [await isOpen(page, "条件"), (await log(page)).includes("実行")],
      [1, false],
    );
    await page.keyboard.press("Enter");
    await soon(
      "離してから押すと、実行する",
      async () => (await log(page)).split("、").filter((name) => name === "実行").length,
      1,
    );
  });

  await group("閉じるのを断る", "Behavior", async (page) => {
    await button(page, "断る Popover").click();
    await soon("開く", () => isOpen(page, "断る"), 1);
    await page.keyboard.press("Escape");
    await soon("Esc を受け取る", () => page.getByTestId("refused").innerText(), "1");
    await settle(page);
    equal("断ると、開いたままになる", await isOpen(page, "断る"), 1);
    await button(page, "値で閉じる").click();
    await soon(
      "値で閉じると、ボタンに戻る",
      async () => [await isOpen(page, "断る"), await focused(page)],
      [0, "断る Popover"],
    );
  });

  await group("開いている間だけ描画する Popover", "Behavior", async (page) => {
    const name = "リアクション";
    for (const row of ["1 行目", "3 行目"]) {
      await button(page, row).click();
      await soon(
        `${row}: 開くと、中の欄にフォーカスが移る`,
        () => focused(page),
        "リアクションを検索",
      );
      await settle(page, 250);
      const [a, b] = [
        await button(page, row).boundingBox(),
        await popover(page, name).boundingBox(),
      ];
      equal(
        `${row}: 押したボタンの下に表示する`,
        [Math.abs(a.x - b.x) <= 1, Math.round(b.y - a.y - a.height)],
        [true, 8],
      );
      await page.keyboard.press("Escape");
      await soon(
        `${row}: Esc で閉じると、ボタンに戻る`,
        async () => [await isOpen(page, name), await focused(page)],
        [0, row],
      );
    }
    await button(page, "2 行目").click();
    await button(page, "確認済み").click();
    await soon(
      "中のボタンで閉じると、ボタンに戻り、onFocus が呼ばれる",
      async () => [
        await isOpen(page, name),
        await focused(page),
        await page.getByTestId("focused").innerText(),
      ],
      [0, "2 行目", "2 行目"],
    );
    await button(page, "1 行目").click();
    await soon("開く", () => focused(page), "リアクションを検索");
    await button(page, "3 行目").click();
    await settle(page, 300);
    const [a, b] = [
      await button(page, "3 行目").boundingBox(),
      await popover(page, name).boundingBox(),
    ];
    equal("別のボタンを押すと、そのボタンの近くに移る", b && Math.abs(a.x - b.x) <= 1, true);
    await page.keyboard.press("Escape");
    await soon(
      "閉じると、最後に押したボタンに戻る",
      async () => [await isOpen(page, name), await focused(page)],
      [0, "3 行目"],
    );
    await button(page, "履歴").click();
    await soon(
      "Trigger がなくても、中のボタンにフォーカスが移る",
      () => focused(page),
      "履歴を消す",
    );
    await page.keyboard.press("Escape");
    await soon(
      "Trigger がなくても、押したボタンに戻る",
      async () => [await isOpen(page, "履歴の一覧"), await focused(page)],
      [0, "履歴"],
    );
  });

  await group("Dialog との組み合わせ", "WithDialog", async (page) => {
    const dialog = page.getByRole("dialog", { name: "請求書を編集" });
    await button(page, "請求書の詳細").click();
    await button(page, "詳細から編集").click();
    await soon(
      "Popover の中のボタンで、Dialog を開く",
      () => dialog.evaluate((e) => e.matches(":modal")),
      true,
    );
    equal("Popover は閉じる", await isOpen(page, "詳細"), 0);
    const inner = button(page, "検索条件");
    await inner.click();
    await soon("Dialog の中で Popover を開く", () => focused(page), "取引先");
    await page.keyboard.press("Escape");
    await soon(
      "Esc で、Popover だけを閉じる",
      async () => [await isOpen(page, "条件"), await open(page).count(), await isFocused(inner)],
      [0, 1, true],
    );
    await inner.click();
    await soon("もう一度開く", () => isOpen(page, "条件"), 1);
    await page.waitForTimeout(550);
    await page.mouse.click(5, 5);
    await soon(
      "背面を押しても、Popover だけを閉じる",
      async () => [await isOpen(page, "条件"), await open(page).count()],
      [0, 1],
    );
    await button(page, "完了").click();
    await soon(
      "Dialog を閉じると、Popover を開いたボタンに戻る",
      async () => [await open(page).count(), await focused(page)],
      [0, "請求書の詳細"],
    );
  });

  await group("signal をそのまま渡す", "Direct", async (page) => {
    const trigger = button(page, "絞り込み");
    const state = async () => [
      await isOpen(page, "絞り込み条件"),
      await trigger.getAttribute("aria-expanded"),
      await focused(page),
    ];
    await renders("開閉する", page, async () => {
      await trigger.click();
      await soon("Trigger で開き、入力欄にフォーカスが移る", state, [1, "true", "取引先"]);
      await trigger.click();
      await soon("もう一度押すと閉じる", state, [0, "false", "絞り込み"]);
      await button(page, "外から開く").click();
      await soon("外から開く", state, [1, "true", "取引先"]);
      await page.keyboard.press("Escape");
      // フォーカスの戻り先は、Safari だけ違う（クリックしたボタンにフォーカスを置かないため）
      await soon("Esc で閉じる", async () => (await state()).slice(0, 2), [0, "false"]);
    });
    const isNear = async (name) => {
      const [box, anchor] = [
        await popover(page, "詳細").boundingBox(),
        await button(page, name).boundingBox(),
      ];
      return box !== null && Math.abs(box.x - anchor.x) <= 1;
    };
    await renders("基準を変えて開く", page, async () => {
      for (const name of ["商事", "物流"]) {
        await button(page, name).click();
        await soon(`${name}: 押したボタンの近くに開く`, () => isNear(name), true);
      }
      await page.keyboard.press("Escape");
      await soon(
        "閉じると、押したボタンに戻る",
        async () => [await isOpen(page, "詳細"), await focused(page)],
        [0, "物流"],
      );
    });
    const locked = async () => [
      await page.getByTestId("locked").innerText(),
      await isOpen(page, "送信中"),
    ];
    await button(page, "送信").click();
    await soon("断る Popover を開く", locked, ["0", 1]);
    await page.keyboard.press("Escape");
    await soon("ブラウザが閉じても、断ると開き直す", locked, ["1", 1]);
    await button(page, "中断").click();
    await soon("値を変えると閉じる", locked, ["1", 0]);
  });

  await group("中に Menu と Combobox を置く", "WithLists", async (page) => {
    const state = async () => [
      await isOpen(page, "一覧の条件"),
      await page.getByRole("menu").filter({ visible: true }).count(),
      await page.getByRole("listbox").filter({ visible: true }).count(),
    ];
    await button(page, "条件").click();
    await soon("Popover を開く", state, [1, 0, 0]);
    await button(page, "並び順").click();
    await soon("Menu を開いても、Popover は開いたまま", state, [1, 1, 0]);
    await page.keyboard.press("Escape");
    await soon("Esc で、Menu だけを閉じる", async () => [...(await state()), await focused(page)], [
      1,
      0,
      0,
      "並び順",
    ]);
    await button(page, "並び順").click();
    await page.getByRole("menuitem", { name: "期限" }).click();
    await soon("項目を選択しても、Popover は開いたまま", state, [1, 0, 0]);
    const input = page.getByRole("combobox", { name: "担当者" });
    await input.click();
    await page.keyboard.press("ArrowDown");
    await soon("Combobox を開く", state, [1, 0, 1]);
    await page.keyboard.press("Escape");
    await soon("Esc で、候補だけを閉じる", state, [1, 0, 0]);
    await page.keyboard.press("Escape");
    await soon(
      "もう一度 Esc で、Popover を閉じる",
      async () => [...(await state()), await focused(page)],
      [0, 0, 0, "条件"],
    );
  });
}
