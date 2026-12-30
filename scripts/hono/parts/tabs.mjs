// Tabs の操作
import { settle } from "../../lib/check.mjs";
import { button, focused } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  const list = (page, name) => page.getByRole("tablist", { name, exact: true });
  const tab = (list, name) => list.getByRole("tab", { name });
  const selected = (list) => list.locator('[aria-selected="true"]').allInnerTexts();
  /** Tab で止まるタブ */
  const stops = (list) =>
    list
      .getByRole("tab")
      .evaluateAll((all) => all.filter((e) => e.tabIndex === 0).map((e) => e.innerText));
  /** 選択中のタブ、止まるタブ、見えている中身 */
  const state = async (list) => [
    await selected(list),
    await stops(list),
    await list.locator("..").locator('[data-part="content"]:not([hidden])').allInnerTexts(),
  ];
  const on = (name) => [[name], [name], [`${name}の中身`]];

  await group("Tabs の操作", "Behavior", async (page) => {
    const tabs = list(page, "値を任せる");
    equal("最初の状態", await state(tabs), on("基本情報"));
    await tab(tabs, "請求書").click();
    await soon("クリックで選択", () => state(tabs), on("請求書"));
    equal("押したタブにフォーカスを置く（Safari でも）", await focused(page), "請求書");
    equal(
      "中身とタブが結び付く",
      await tabs.evaluate((e) => {
        const trigger = e.querySelector('[aria-selected="true"]');
        const content = document.getElementById(trigger.getAttribute("aria-controls"));
        return [content.innerText, content.getAttribute("aria-labelledby") === trigger.id];
      }),
      ["請求書の中身", true],
    );
    for (const [key, name] of [
      ["ArrowRight", "メモ"],
      ["ArrowRight", "基本情報"],
      ["ArrowLeft", "メモ"],
      ["Home", "基本情報"],
      ["End", "メモ"],
    ]) {
      await page.keyboard.press(key);
      await soon(
        `${key} で ${name} に移る（無効なタブは飛ばす）`,
        async () => [await focused(page), ...(await state(tabs))],
        [name, ...on(name)],
      );
    }
    await page.keyboard.press("Alt+ArrowLeft");
    await settle(page);
    equal("Alt と矢印キーでは移らない", await selected(tabs), ["メモ"]);
  });

  await group("Tabs の値", "Behavior", async (page) => {
    const tabs = list(page, "値を持つ");
    await tab(tabs, "請求書").click();
    await soon(
      "onValueChange で値を受け取る",
      async () => [await page.getByTestId("value").innerText(), ...(await state(tabs))],
      ["invoice", ...on("請求書")],
    );
    await page.keyboard.press("ArrowRight");
    await soon(
      "矢印キーでも値を受け取る",
      async () => [await page.getByTestId("value").innerText(), await focused(page)],
      ["memo", "メモ"],
    );
    await tab(tabs, "基本情報").click();
    await soon("先頭に戻す", () => state(tabs), on("基本情報"));
    await button(page, "メモに移動").click();
    await soon("外から値を変える", () => state(tabs), on("メモ"));
    const refused = list(page, "変更を断る");
    await tab(refused, "メモ").click();
    await settle(page);
    equal("変更を断ると、選択も中身も変わらない", await state(refused), on("基本情報"));
    const empty = list(page, "選択なし");
    equal("選択がないときは、先頭のタブで止まる", await state(empty), [[], ["基本情報"], []]);
    await tab(empty, "メモ").click();
    await soon("選択がない状態から選ぶ", () => state(empty), on("メモ"));
  });

  await group("Tabs の縦の並びと手動の選択", "Behavior", async (page) => {
    const tabs = list(page, "縦");
    await tab(tabs, "基本情報").focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    equal(
      "矢印キーではフォーカスだけを動かす",
      [await focused(page), await selected(tabs)],
      ["請求書", ["基本情報"]],
    );
    await page.keyboard.press("ArrowRight");
    equal("縦の並びでは、→ で動かない", await focused(page), "請求書");
    await page.keyboard.press("Enter");
    await soon("Enter で選ぶ", () => state(tabs), on("請求書"));
  });

  await group("Tabs の増減", "Behavior", async (page) => {
    const tabs = list(page, "増減");
    await tab(tabs, "選べない").click();
    await settle(page);
    equal("onClick で preventDefault すると選ばない", await selected(tabs), ["消えるタブ"]);
    await button(page, "タブを無効にする").click();
    await soon("選択中のタブが無効になると、先頭のタブで止まる", () => stops(tabs), ["選べない"]);
    await button(page, "タブを消す").click();
    await soon(
      "選択中のタブが消えても、先頭のタブで止まる",
      async () => [await tabs.getByRole("tab").count(), await stops(tabs)],
      [2, ["選べない"]],
    );
    await button(page, "現在は b").click();
    await soon(
      "Context の setValue で選ぶ",
      async () => [await selected(tabs), await stops(tabs), await button(page, "現在は c").count()],
      [["残るタブ"], ["残るタブ"], 1],
    );
  });
}
