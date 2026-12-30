// 部品に key を付けても、警告が出ないこと。警告があると、画面を表示するだけの検査も「エラーがない」で失敗する
import { button } from "../helpers.mjs";

export default async function ({ group, soon, renders }) {
  await group("key を付けた項目に渡した値", "Direct", async (page) => {
    const states = () =>
      page
        .locator('[role^="menuitem"]')
        .evaluateAll((all) =>
          all.map((e) => [
            e.textContent,
            e.getAttribute("aria-checked"),
            e.getAttribute("title"),
            e.getAttribute("aria-disabled"),
          ]),
        );
    await soon("最初の値", states, [
      ["枠線", "false", "変更前", null],
      ["佐藤", "true", null, null],
      ["鈴木", "false", null, null],
    ]);
    await renders("値を変える", page, async () => {
      await button(page, "値を変更").click();
      await soon("変更を反映する", states, [
        ["枠線", "true", "変更後", null],
        ["佐藤", "false", null, null],
        ["鈴木", "true", null, null],
      ]);
      await button(page, "無効にする").click();
      await soon("無効にする", states, [
        ["枠線", "true", "変更後", "true"],
        ["佐藤", "false", null, "true"],
        ["鈴木", "true", null, "true"],
      ]);
    });
  });
}
