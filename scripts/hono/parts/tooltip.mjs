// Tooltip の操作
import { settle } from "../../lib/check.mjs";
import { button, focused, open } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon, renders }) {
  const tab = engine === "webkit" ? "Alt+Tab" : "Tab";
  /** 表示している説明 */
  const shown = (page) => page.locator('[role="tooltip"]:popover-open').allInnerTexts();
  const log = (page) => page.getByTestId("log").innerText();
  const clear = async (page) => {
    await button(page, "記録を消す").evaluate((e) => e.click());
    await soon("記録を消す", () => log(page), "");
  };
  const recalc = "消費税と合計金額を計算し直します。";

  await group("マウス", "Behavior", async (page) => {
    const trigger = button(page, "再計算");
    equal("表示する前は、説明を渡さない", await trigger.getAttribute("aria-describedby"), null);
    await trigger.hover();
    await soon("乗せると表示する", () => shown(page), [recalc]);
    await soon(
      "説明として渡す",
      () =>
        trigger.evaluate(
          (e) => document.getElementById(e.getAttribute("aria-describedby"))?.textContent,
        ),
      recalc,
    );
    equal(
      "利用側の onPointerEnter も 1 回呼ばれ、フォーカスは動かない",
      [await log(page), await focused(page)],
      ["Trigger の onPointerEnter、表示", "body"],
    );
    await settle(page, 250);
    const [a, b] = [
      await trigger.boundingBox(),
      await page.locator('[role="tooltip"]:popover-open').boundingBox(),
    ];
    equal(
      "ボタンと重ならず、近くに表示する",
      b.y >= a.y + a.height
        ? b.y - a.y - a.height < 12
        : a.y - b.y - b.height < 12 && a.y >= b.y + b.height,
      true,
    );
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
    await page.waitForTimeout(1700);
    equal("説明の上に移しても、表示したままにする", await shown(page), [recalc]);
    await page.mouse.move(2, 2);
    await soon("離れると消える", () => shown(page), []);
    await trigger.hover();
    await soon("もう一度表示する", () => shown(page), [recalc]);
    await button(page, "削除").hover();
    await soon("表示中に別のボタンに移ると、待たずに切り替える", () => shown(page), ["削除"]);
    equal(
      "名前と同じ文は、説明として渡さない",
      await button(page, "削除").getAttribute("aria-describedby"),
      null,
    );
    await page.keyboard.press("Escape");
    await soon("Esc で消える", () => shown(page), []);
    await clear(page);
    await trigger.hover();
    await soon("また表示する", () => shown(page), [recalc]);
    await trigger.click();
    await soon("押すと消える", () => shown(page), []);
    await settle(page, 300);
    equal(
      "押したあとは、表示しない",
      [await shown(page), (await log(page)).includes("クリック")],
      [[], true],
    );
  });

  await group("フォーカス", "Behavior", async (page) => {
    await button(page, "削除").focus();
    await page.keyboard.press(`Shift+${tab}`);
    await soon("キーボードで移ると表示する", async () => [await focused(page), await shown(page)], [
      "再計算",
      [recalc],
    ]);
    equal(
      "onFocus が、渡した所ごとに 1 回だけ呼ばれる",
      (await log(page)).split("、").sort(),
      ["Button の onFocus", "Trigger の onFocus", "表示"].sort(),
    );
    await clear(page);
    await page.keyboard.press(tab);
    await soon(
      "離れると消え、次のものを表示する",
      async () => [await focused(page), await shown(page)],
      ["削除", ["削除"]],
    );
    await soon(
      "onBlur が 1 回だけ呼ばれる",
      async () => (await log(page)).split("、").sort(),
      ["Trigger の onBlur", "非表示"].sort(),
    );
    await page.mouse.click(2, 2);
    await soon("ほかの場所を押すと消える", () => shown(page), []);
    await button(page, "無効にできる").focus();
    await settle(page, 200);
    equal("マウスを使ったあとは、フォーカスだけでは表示しない", await shown(page), []);
  });

  await group("タッチと無効", "Behavior", async (page) => {
    await button(page, "無効にできる").dispatchEvent("pointerenter", { pointerType: "touch" });
    await settle(page, 200);
    equal("タッチでは表示しない", await shown(page), []);
    await button(page, "無効にできる").hover();
    await soon("無効でなければ表示する", () => shown(page), ["無効にできる説明"]);
    await button(page, "無効にする").evaluate((e) => e.click());
    await soon("表示中に無効にすると、消える", () => shown(page), []);
    await page.mouse.move(2, 2);
    await button(page, "無効にできる").hover();
    await settle(page, 200);
    equal("無効の間は、表示しない", await shown(page), []);
  });

  await group("Dialog と Popover", "Behavior", async (page) => {
    await button(page, "Dialog を開く").click();
    await soon("開く", () => open(page).count(), 1);
    await button(page, "中の再計算").hover();
    await soon("Dialog の中で表示する", () => shown(page), ["中の説明"]);
    await page.keyboard.press("Escape");
    await soon(
      "Esc で、Dialog も一緒に閉じる",
      async () => [await shown(page), await open(page).count(), await focused(page)],
      [[], 0, "Dialog を開く"],
    );
    const trigger = button(page, "絞り込み");
    await trigger.hover();
    await soon("Popover のボタンにも表示する", () => shown(page), ["条件で絞り込みます。"]);
    await trigger.click();
    await soon(
      "押すと、説明が消えて Popover が開く",
      async () => [await shown(page), await focused(page)],
      [[], "適用"],
    );
    await page.mouse.move(2, 2);
    await page.keyboard.press("Escape");
    await soon(
      "Esc で閉じて戻ると、説明を表示する",
      async () => [await focused(page), await shown(page)],
      ["絞り込み", ["条件で絞り込みます。"]],
    );
  });

  await group("signal をそのまま渡す", "Direct", async (page) => {
    /** 表示中の説明と、ボタンに説明として付いているか */
    const state = async (name) => [
      await shown(page),
      (await button(page, name).getAttribute("aria-describedby")) !== null,
    ];
    const press = (name) => button(page, name).evaluate((e) => e.click());
    const away = () => page.mouse.move(2, 2);
    const notified = [["申請者に通知されます。"], true];
    await renders("表示を切り替える", page, async () => {
      for (const time of ["1 回目", "2 回目"]) {
        await button(page, "承認").hover();
        await soon(`${time}: マウスを乗せると表示する`, () => state("承認"), notified);
        await away();
        await soon(`${time}: 離れると消える`, () => state("承認"), [[], false]);
      }
      await button(page, "承認").hover();
      await soon("もう一度表示する", () => state("承認"), notified);
      await press("無効にする");
      await soon("表示中に無効にすると、消える", () => state("承認"), [[], false]);
      await away();
      await button(page, "承認").hover();
      await settle(page, 300);
      equal("無効の間は、表示しない", await state("承認"), [[], false]);
      await away();
      await press("有効にする");
      await button(page, "承認").hover();
      await soon("有効に戻すと、表示する", () => state("承認"), notified);
      await press("外から表示");
      await soon(
        "外から表示すると、ほかの説明は消える",
        async () => [await state("差し戻し"), (await state("承認"))[1]],
        [[["申請者が修正できます。"], true], false],
      );
      await page.keyboard.press("Escape");
      await soon("外から表示したものも、Esc で消える", () => state("差し戻し"), [[], false]);
    });
  });
}
