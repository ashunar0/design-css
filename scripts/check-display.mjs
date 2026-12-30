// Breadcrumbs・DescriptionList・Timeline の、読み上げに渡る内容と配置を、確認画面で確かめる。
//   pnpm check:display            3 つのブラウザを同時に動かす
//   pnpm check:display chromium   1 つだけ動かす
import { check } from "./lib/check.mjs";

await check("#breadcrumbs", async ({ engine, group, same }) => {
  await group("Breadcrumbs", async (page) => {
    const nav = page.getByRole("navigation", { name: "現在の位置" });
    same(
      "矢印を読み上げず、リンクと現在のページを並べる",
      await nav.ariaSnapshot(),
      [
        '- navigation "現在の位置":',
        "  - list:",
        "    - listitem:",
        '      - link "ホーム":',
        '        - /url: "#breadcrumbs"',
        "    - listitem:",
        '      - link "経費申請":',
        '        - /url: "#breadcrumbs"',
        "    - listitem: EX-1042",
      ].join("\n"),
    );
    same("現在のページ", await nav.locator('[aria-current="page"]').allInnerTexts(), ["EX-1042"]);
    same(
      "区切りは項目の間だけ",
      await nav
        .getByRole("listitem")
        .evaluateAll((all) => all.map((e) => getComputedStyle(e, "::before").content !== "none")),
      [false, true, true],
    );
    const router = page.getByRole("navigation", { name: "取引先の位置" }).getByRole("link");
    same(
      "asChild は、子の要素をリンクにする",
      await router.evaluate((e) => [e.tagName, e.getAttribute("href"), e.dataset.part]),
      ["A", "#breadcrumbs", "link"],
    );

    const narrow = page.getByRole("navigation", { name: "承認ルートの位置" });
    same(
      "狭い幅では折り返し、はみ出さない",
      await narrow.evaluate((e) => {
        const items = [...e.querySelectorAll("li")];
        return [
          new Set(items.map((item) => item.offsetTop)).size > 1,
          e.scrollWidth <= e.clientWidth,
          items.at(-1).offsetHeight > 2 * items[0].offsetHeight - 10,
        ];
      }),
      [true, true, true],
    );
    if (engine === "chromium") {
      await page.emulateMedia({ forcedColors: "active" });
      same(
        "ハイコントラスト表示でも矢印が見える",
        await nav
          .getByRole("listitem")
          .last()
          .evaluate((e) => {
            const probe = document.body.appendChild(
              Object.assign(document.createElement("i"), { style: "color: CanvasText" }),
            );
            return (
              getComputedStyle(e, "::before").backgroundColor === getComputedStyle(probe).color
            );
          }),
        true,
      );
    }
  });

  await group("DescriptionList", async (page) => {
    const list = page.getByTestId("description-list");
    same(
      "項目名と値を組にして渡す",
      await list
        .locator(":scope > div")
        .evaluateAll((all) => all.map((e) => [...e.children].map((child) => child.tagName).join())),
      Array(4).fill("DT,DD"),
    );
    const layout = (target) =>
      target.evaluate((e) => {
        const box = (child) => child.getBoundingClientRect();
        const [terms, details] = ["dt", "dd"].map((tag) => [...e.querySelectorAll(tag)]);
        return {
          columns: new Set(details.map((detail) => Math.round(box(detail).left))).size === 1,
          term: Math.round(box(details[0]).left - box(terms[0]).left),
          inside: [...terms, ...details].every(
            (child) =>
              child.scrollWidth <= child.clientWidth && box(child).right <= box(e).right + 0.5,
          ),
        };
      });
    same("値の左端がそろい、項目名の列は 128px（間隔は 16px）", await layout(list), {
      columns: true,
      term: 144,
      inside: true,
    });
    same(
      "項目名の幅を変えられ、長い文字は折り返す",
      await layout(page.getByTestId("description-list-narrow")),
      { columns: true, term: 96, inside: true },
    );
    same(
      "align を center にすると、項目名と値の中央がそろう",
      await list.locator('[data-align="center"]').evaluateAll((all) =>
        all.map((e) => {
          const [term, details] = [...e.children].map((child) => child.getBoundingClientRect());
          return Math.abs(term.top + term.height / 2 - details.top - details.height / 2) < 1;
        }),
      ),
      [true, true],
    );
  });

  await group("Timeline", async (page) => {
    const list = page.getByTestId("timeline");
    same(
      "順番のあるリストで、丸は読み上げない",
      [
        await list.evaluate((e) => e.tagName),
        await list.getByRole("listitem").count(),
        await list
          .locator('[data-part="indicator"]')
          .evaluateAll((all) => all.every((e) => e.getAttribute("aria-hidden") === "true")),
      ],
      ["OL", 4, true],
    );
    same(
      "進行中の段階だけに aria-current が付く",
      await list
        .getByRole("listitem")
        .evaluateAll((all) => all.map((e) => e.getAttribute("aria-current"))),
      [null, null, "step", null],
    );
    same(
      "線は、丸の下端から次の丸の上端まで引き、最後の段階には引かない",
      await list.getByRole("listitem").evaluateAll((all) =>
        all.map((item, index) => {
          const line = getComputedStyle(item, "::after");
          if (line.content === "none") return null;
          const box = (e) => e.querySelector('[data-part="indicator"]').getBoundingClientRect();
          const top = item.getBoundingClientRect().top + Number.parseFloat(line.top);
          return (
            Math.abs(top - box(item).bottom) < 1 &&
            Math.abs(top + Number.parseFloat(line.height) - box(all[index + 1]).top) < 1
          );
        }),
      ),
      [true, true, true, null],
    );
    if (engine === "chromium") {
      await page.emulateMedia({ forcedColors: "active" });
      same(
        "ハイコントラスト表示でも、線と印が見える",
        await list
          .getByRole("listitem")
          .first()
          .evaluate((e) => {
            const text = getComputedStyle(
              document.body.appendChild(
                Object.assign(document.createElement("i"), { style: "color: CanvasText" }),
              ),
            ).color;
            return [
              getComputedStyle(e, "::after"),
              getComputedStyle(e.querySelector('[data-part="indicator"]'), "::before"),
            ].map((style) => style.backgroundColor === text);
          }),
        [true, true],
      );
    }
  });
});
