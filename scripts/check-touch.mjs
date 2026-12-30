// タッチ端末での、入力欄と Select の文字の大きさと、押せる範囲を、確認画面で確かめる。
//   pnpm check:touch            3 つのブラウザを同時に動かす
//   pnpm check:touch chromium   1 つだけ動かす
import { check } from "./lib/check.mjs";

const INPUTS =
  'main :is(input:not([type="checkbox"], [type="radio"], [type="hidden"], [type="file"]), textarea)';
// Breadcrumbs や DescriptionList の item は、押せない行なので除く
const TARGETS =
  'main :is(button, a[href], [role="tab"], [data-part="control"][type="checkbox"], [data-part="item-control"], [data-part="item"]:not(li, dl > *))[data-scope]';

await check("#press", async ({ engine, group, same }) => {
  for (const design of ["hisui", "kohaku", "sample"]) {
    const query = `design=${design}&theme=light`;
    const sizes = (page) =>
      page.locator(INPUTS).evaluateAll((all) => {
        const visible = all.filter((e) => e.dataset.scope && e.checkVisibility());
        return {
          count: visible.length > 20,
          small: visible.filter((e) => Number.parseFloat(getComputedStyle(e).fontSize) < 16).length,
        };
      });

    /** Select の選択欄と、同じ大きさ（data-size）の入力欄の文字。候補の一覧は、開かなくても調べられる */
    const compare = (page) =>
      page.evaluate(() => {
        const font = (e) => getComputedStyle(e).fontSize;
        const fonts = (scope, part) =>
          Object.fromEntries(
            ["xs", "sm", "md", "lg"].map((size) => {
              // Combobox は、入力欄に大きさの属性が付く
              const all = [
                ...document.querySelectorAll(`main [data-scope="${scope}"][data-part="${part}"]`),
              ].filter((e) => (e.dataset.size ?? "md") === size);
              return [size, [...new Set(all.map(font))].join()];
            }),
          );
        return {
          select: fonts("select", "trigger"),
          input: fonts("combobox", "input"),
          items: ["select", "combobox"].map((scope) =>
            font(document.querySelector(`[data-scope="${scope}"][data-part="item"]`)),
          ),
        };
      });
    /** 文字が欠けている Select */
    const cut = (page) =>
      page
        .locator('main [data-scope="select"][data-part="value-text"]')
        .evaluateAll((all) =>
          all
            .filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth)
            .map((e) => e.textContent),
        );

    // Firefox は isMobile に対応していない
    if (engine !== "firefox")
      await group(
        `${design}: タッチ端末の入力欄`,
        async (page) => {
          same(
            "タッチ端末とみなす",
            await page.evaluate(() => matchMedia("(pointer: coarse)").matches),
            true,
          );
          same("すべての入力欄の文字が 16px 以上", await sizes(page), { count: true, small: 0 });
          const { select, input, items } = await compare(page);
          same(
            "Select の文字が 16px 以上",
            Object.values(select).map((size) => Number.parseFloat(size) >= 16),
            [true, true, true, true],
          );
          same("Select と入力欄の文字の大きさが、どの大きさの欄でも同じ", select, input);
          same("候補の一覧の文字は変えない", items, ["14px", "14px"]);
          same(
            "狭い枠に 3 つ並べても、2 桁の数字が欠けない",
            [
              await page.getByTestId("narrow").getByRole("combobox").allInnerTexts(),
              (await cut(page)).filter((text) => text === "28"),
            ],
            [["28", "28", "28"], []],
          );
          same(
            "Select の選択欄は 1 行のまま",
            await page
              .locator('main [data-scope="select"][data-part="value-text"]')
              .evaluateAll(
                (all) =>
                  all.filter(
                    (e) =>
                      e.checkVisibility() &&
                      e.offsetHeight >= 2 * Number.parseFloat(getComputedStyle(e).fontSize),
                  ).length,
              ),
            0,
          );
        },
        { query, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
      );

    await group(
      `${design}: パソコン`,
      async (page) => {
        same("入力欄の文字は、デザインの大きさのまま", (await sizes(page)).small > 0, true);
        const narrow = await page.locator(TARGETS).evaluateAll((all) =>
          all.flatMap((element) => {
            // 文の中のリンクは対象外（WCAG 2.5.8 の例外）
            if (
              !element.checkVisibility({ visibilityProperty: true }) ||
              element.matches(':disabled, [aria-disabled="true"], [data-scope="link"]')
            )
              return [];
            element.scrollIntoView({ block: "center", inline: "center" });
            // ラベルのある部品は、ラベルを含めた範囲を押せる
            const owner = element.closest("label") ?? element;
            const { x, y, width, height } = owner.getBoundingClientRect();
            const [cx, cy] = [x + width / 2, y + height / 2];
            // 縦と横に 1px ずつずらして、押せる長さを測る。端数の分だけ短くなることがある
            const length = (dx, dy) =>
              Array.from({ length: 49 }, (_, i) => i - 24).filter((i) =>
                owner.contains(document.elementFromPoint(cx + dx * i, cy + dy * i)),
              ).length;
            const size = [length(1, 0), length(0, 1)];
            return Math.min(...size) >= 23
              ? []
              : [
                  `${element.closest("section").id}: ${element.dataset.scope}/${element.dataset.part} ${size}`,
                ];
          }),
        );
        same("押せる範囲が 24px 以上", [...new Set(narrow)], []);
        same(
          "すばやく 2 回押しても拡大しない",
          await page
            .locator(TARGETS)
            .evaluateAll(
              (all) => all.filter((e) => getComputedStyle(e).touchAction !== "manipulation").length,
            ),
          0,
        );
      },
      { query },
    );
  }

  await group("自動修正", async (page) => {
    same(
      "数字と日付の欄では、自動修正をしない",
      await page
        .locator(
          'main :is([data-scope="number-input"], [data-scope="date-picker"], [data-scope="combobox"])[data-part="input"]',
        )
        .evaluateAll((all) => all.filter((e) => e.getAttribute("autocorrect") !== "off").length),
      0,
    );
  });
});
