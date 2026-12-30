// 短い書き方（<Select items={…} /> など）が、組み立てる書き方と同じ HTML になり、フォームでも動くことを確かめる。
//   pnpm check:short
import { check, settle } from "./lib/check.mjs";

await check("#short-form", async ({ group, same }) => {
  await group("組み立てる書き方との比較", async (page) => {
    const pairs = page.locator("[data-pair]");
    same("比べる組の数", await pairs.count(), 15);
    for (const pair of await pairs.all()) {
      // id は部品ごとに違うので、出てきた順の番号に置き換える
      const html = await pair.evaluate((e) =>
        [...e.children].map((side) => {
          const ids = new Map();
          return side.innerHTML.replace(
            /_r_\w+?_/g,
            (id) => ids.get(id) ?? ids.set(id, `#${ids.size}`).get(id),
          );
        }),
      );
      same(await pair.getAttribute("data-pair"), [html[0].length > 50, html[0]], [true, html[1]]);
    }
  });

  await group("Select と Field", async (page) => {
    const field = page.locator('[data-pair="Select（Field）"] > div').first();
    const trigger = field.getByRole("combobox", { name: "短い書き方の欄" });
    const described = await trigger.evaluate((e) =>
      e
        .getAttribute("aria-describedby")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent),
    );
    same(
      "補足文とエラーの文",
      described.sort(),
      ["あとで変更できます。", "選択してください。"].sort(),
    );
    same(
      "必須とエラー",
      await trigger.evaluate((e) => [
        e.getAttribute("aria-required"),
        e.getAttribute("aria-invalid"),
      ]),
      ["true", "true"],
    );
    same(
      "無効",
      await page
        .locator('[data-pair="Select（Field、無効）"] > div')
        .first()
        .getByRole("combobox")
        .isDisabled(),
      true,
    );
    same(
      "Field の外では aria-label が名前になる",
      await page
        .locator('[data-pair="Select"] > div')
        .first()
        .getByRole("combobox", { name: "短い書き方の権限" })
        .count(),
      1,
    );
  });

  await group("フォーム", async (page) => {
    const form = page.locator("#short-form form");
    const sent = async () => {
      await form.getByRole("button", { name: "短い書き方の送信" }).click();
      await settle(page);
      return decodeURIComponent(await page.getByTestId("short-sent").innerText());
    };
    const values = async () => JSON.parse(await page.getByTestId("short-values").innerText());
    const choose = async (name, option) => {
      await form.getByRole("combobox", { name }).click();
      await page.getByRole("option", { name: option, exact: true }).click();
      await settle(page);
    };
    same("最初の送信", await sent(), "own=editor&policy=open");
    await choose("値を持つ権限", "管理者");
    await choose("値を任せる権限", "管理者");
    await choose("短い書き方の日数", "2");
    await form.getByLabel("承認制").check();
    await form.getByLabel("送信する同意").check();
    await form.getByLabel("送信する非公開").check();
    same("onValueChange の値", await values(), ["admin", 2]);
    same(
      "選択したあとの送信",
      await sent(),
      "role=admin&own=admin&policy=approval&agree=on&private=on",
    );
    await form.getByRole("button", { name: "選択を解除" }).click();
    await settle(page);
    same("解除すると null", await values(), [null, 2]);
    same("解除したあとの送信", await sent(), "own=admin&policy=approval&agree=on&private=on");
    await choose("値を持つ権限", "編集者");
    await form.getByRole("button", { name: "短い書き方のリセット" }).click();
    await settle(page);
    same("リセットすると、最初の値が onValueChange に届く", await values(), [null, 1]);
    same("リセットしたあとの表示", await form.getByRole("combobox").allInnerTexts(), [
      "未選択",
      "編集者",
      "1",
    ]);
    same("リセットしたあとの送信", await sent(), "own=editor&policy=open");
  });
});
