// 状態を持たない部品の操作。React 版の check:parts と check:short のうち、この部品に関わる項目
import { settle } from "../../lib/check.mjs";
import { button } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  await group("Alert の短い書き方", "AlertPairs", async (page) => {
    for (const pair of await page.locator("[data-pair]").all()) {
      const [short, parts] = await pair.evaluate((e) =>
        [...e.children].map((side) => side.innerHTML),
      );
      equal(
        `${await pair.getAttribute("data-pair")}: 組み立てる書き方と同じ HTML`,
        [short.length > 50, short],
        [true, parts],
      );
    }
  });

  await group("Link と Alert", "Press", async (page) => {
    await button(page, "再送信").click();
    await soon("Link を付けた button を押せる", () => page.getByTestId("count").innerText(), "1");
    const badge = page.locator('[data-scope="badge"]');
    await soon(
      "Badge の種類と文字が変わる",
      async () => [await badge.getAttribute("data-tone"), await badge.innerText()],
      ["success", "送信済み"],
    );
    await page.getByLabel("メモ").fill("入力中");
    await button(page, "エラーの切り替え").click();
    const alert = page.getByRole("alert");
    await soon(
      "あとから表示した Alert",
      () =>
        alert.evaluateAll((all) =>
          all.map((e) => [...e.children].map((child) => child.dataset.part)),
        ),
      [["icon", "title", "description", "actions"]],
    );
    equal("入力中の文字は残る", await page.getByLabel("メモ").inputValue(), "入力中");
    await alert.getByRole("button", { name: "閉じる" }).click();
    await soon("Alert の中のボタンで閉じる", () => alert.count(), 0);
  });

  await group("Sidebar と AppShell", "Shell", async (page) => {
    const nav = page.getByRole("navigation", { name: "メインメニュー" });
    const link = (name) => nav.getByRole("link", { name });
    const current = () => nav.locator('[aria-current="page"]').allInnerTexts();
    equal(
      "見出しが一覧の名前になる",
      await nav.getByRole("list", { name: "チャンネル" }).getByRole("listitem").count(),
      2,
    );
    equal("子が付けた aria-current を残す", await current(), ["ホーム", "ルーターのリンク"]);
    equal(
      "未読を説明として伝える",
      [
        await link("請求").getAttribute("aria-description"),
        await link("全体連絡").getAttribute("aria-description"),
      ],
      ["未読あり", null],
    );
    await link("請求").click();
    await soon("現在のページが変わる", current, ["請求", "ルーターのリンク"]);
    equal("見出しも変わる", await page.getByRole("heading", { level: 1 }).innerText(), "請求");
    await button(page, "スクロール").click();
    const scrollTop = () => page.getByTestId("main").evaluate((e) => e.scrollTop);
    await soon("ref で、Body をスクロールする", scrollTop, 100);
    const panel = page.getByRole("complementary", { name: "スレッド" });
    await button(page, "スレッド").click();
    await soon("右の欄を開く", () => panel.count(), 1);
    equal("右の欄を開いても、スクロールの位置は変わらない", await scrollTop(), 100);
    await button(page, "スレッド").click();
    await soon("右の欄を閉じる", () => panel.count(), 0);
    await settle(page);
  });
}
