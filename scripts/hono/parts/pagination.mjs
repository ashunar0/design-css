// Pagination の操作。React 版の check:list のうち、Pagination に関わる項目
import { settle } from "../../lib/check.mjs";
import { button, focused, hold } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon }) {
  const nav = (page, name) => page.getByRole("navigation", { name, exact: true });
  const current = (nav) => nav.locator('[aria-current="page"]').allInnerTexts();

  await group("Pagination の操作", "Behavior", async (page) => {
    const pages = nav(page, "請求書");
    const labels = () =>
      pages.locator('[data-part="item"], [data-part="ellipsis"]').allInnerTexts();
    equal(
      "現在のページ",
      [await current(pages), await labels()],
      [["5"], ["1", "…", "4", "5", "6", "…", "10"]],
    );
    await pages.getByRole("button", { name: "6 ページ目" }).click();
    await soon("番号で移動", () => current(pages), ["6"]);
    // Safari は、クリックしたボタンにフォーカスを置かない
    equal(
      "押した番号にフォーカスが残る",
      await focused(page),
      engine === "webkit" ? "body" : "6 ページ目",
    );
    const next = pages.getByRole("button", { name: "次のページ" });
    await next.focus();
    for (const expected of ["7", "8", "9", "10"]) {
      await page.keyboard.press("Enter");
      await soon(`Enter で ${expected} に進む`, () => current(pages), [expected]);
    }
    equal("最後のページの並び", await labels(), ["1", "…", "6", "7", "8", "9", "10"]);
    equal(
      "端では aria-disabled になり、フォーカスが残る",
      [await next.getAttribute("aria-disabled"), await focused(page)],
      ["true", "次のページ"],
    );
    await page.keyboard.press("Enter");
    await settle(page);
    equal(
      "端で押しても移動しない",
      [await current(pages), await page.getByTestId("calls").innerText()],
      [["10"], "5"],
    );
    await pages.getByRole("button", { name: "最初のページ" }).press("Enter");
    await soon(
      "最初のページ",
      async () => [
        await current(pages),
        await pages.getByRole("button", { name: "前のページ" }).getAttribute("aria-disabled"),
      ],
      [["1"], "true"],
    );
    equal("範囲の表示", await page.getByTestId("range").innerText(), "1〜20 件 / 196 件");
    await next.focus();
    await hold(page);
    equal("Enter を押し続けても、1 ページだけ進む", await current(pages), ["2"]);
    await pages.getByRole("button", { name: "最後のページ" }).click();
    await soon("最後のページ", () => current(pages), ["10"]);
    await button(page, "絞り込む").click();
    await soon(
      "件数が減ると、最後のページになる",
      async () => [
        await current(pages),
        await labels(),
        await page.getByTestId("range").innerText(),
      ],
      [["2"], ["1", "2"], "21〜30 件 / 30 件"],
    );
    await pages.getByRole("button", { name: "前のページ" }).click();
    await soon("絞り込んだあとも移動できる", () => current(pages), ["1"]);
    await button(page, "2 ページ目に移動").click();
    await soon("Context の setPage で移動", () => current(pages), ["2"]);
  });

  await group("Pagination の値と asChild", "Behavior", async (page) => {
    const own = nav(page, "値を任せる");
    await own.getByRole("button", { name: "3 ページ目" }).click();
    await soon("値を渡さなくても移動する", () => current(own), ["3"]);
    const router = nav(page, "ルーターのリンク");
    const prev = router.getByText("前へ");
    equal(
      "端の asChild は押せない",
      await prev.evaluate((e) => [e.tagName, e.getAttribute("aria-disabled"), e.tabIndex]),
      ["A", "true", -1],
    );
    await prev.click({ force: true });
    equal("端の asChild を押しても、リンク先に移らない", new URL(page.url()).hash, "");
    await router.getByRole("button", { name: "2 ページ目" }).click();
    await settle(page);
    equal("onClick で preventDefault すると移動しない", await current(router), ["1"]);
    await router.getByText("次へ").click();
    await soon(
      "asChild のリンクで移動する",
      async () => [await current(router), new URL(page.url()).hash],
      [["2"], "#next"],
    );
    await soon(
      "端でなくなると、押せるようになる",
      () => prev.evaluate((e) => [e.getAttribute("aria-disabled"), e.getAttribute("tabindex")]),
      [null, null],
    );
    const refused = nav(page, "変更を断る");
    await refused.getByRole("button", { name: "2 ページ目" }).click();
    await settle(page);
    equal("変更を断ると、移動しない", await current(refused), ["1"]);
  });
}
