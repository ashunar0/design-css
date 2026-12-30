// Table の列の固定を、確認画面と見本の画面で確かめる。
//   pnpm check:table            3 つのブラウザを同時に動かす
//   pnpm check:table chromium   1 つだけ動かす
import { check, settle } from "./lib/check.mjs";

await check("#table", async ({ engine, group, same }) => {
  const focused = (page) => page.evaluate(() => document.activeElement.innerText.trim());
  // Mac の Safari は、標準では Tab でボタンに移動しない。Playwright の WebKit も同じ
  const tab = engine === "webkit" ? "Alt+Tab" : "Tab";
  const rootOf = (page, name) => page.getByRole("table", { name, exact: true }).locator("..");
  /** 行ごとの、固定したセルの左端の位置 */
  const pins = (root) =>
    root.evaluate((e) => {
      const left = e.getBoundingClientRect().left + e.clientLeft;
      return [...e.querySelectorAll("tr")].map((row) =>
        [...row.cells]
          .filter((cell) => getComputedStyle(cell).position === "sticky")
          .map((cell) => Math.round(cell.getBoundingClientRect().left - left)),
      );
    });
  const scrollTo = async (page, root, left, top = 0) => {
    await root.evaluate((e, [left, top]) => e.scrollTo(left, top), [left, top]);
    await settle(page, 200);
  };

  await group("Table の列の固定", async (page) => {
    const root = rootOf(page, "列の固定（plain）");
    await root.scrollIntoViewIfNeeded();
    const before = await pins(root);
    same(
      "固定する列の数（合計の行は、2 列にまたがる 1 つのセル）",
      before.map((row) => row.length),
      [2, 2, 2, 2, 2, 1],
    );
    same(
      "スクロールしていないときは、境目を表示しない",
      await root.evaluate((e) => "scrolled" in e.dataset),
      false,
    );
    await scrollTo(page, root, 100);
    same("横にスクロールしても動かない", await pins(root), before);
    same(
      "スクロールすると、境目を表示する",
      await root.evaluate(
        (e) => getComputedStyle(e.querySelector("tbody tr").cells[1], "::after").borderRightStyle,
      ),
      "solid",
    );
    // 中身が長くなって列の幅が変わったとき
    await root.evaluate((e) => {
      for (const row of e.querySelectorAll("tbody tr")) row.cells[0].style.paddingRight = "30px";
    });
    await settle(page, 200);
    same("列の幅が変わると、2 列目の位置も変わる", (await pins(root))[1][1], before[1][1] + 30);

    const both = rootOf(page, "列と見出しの固定");
    await both.scrollIntoViewIfNeeded();
    await scrollTo(page, both, 100, 100);
    same(
      "見出しの固定と併用すると、左上のセルが一番手前になる",
      await both.evaluate((e) => {
        const box = e.getBoundingClientRect();
        return [
          [60, 10],
          [200, 10],
          [60, 100],
        ].map(([x, y]) => {
          const cell = document.elementFromPoint(box.left + x, box.top + y).closest("th, td");
          return `${cell.closest("thead") ? "見出し" : "本文"} ${cell.cellIndex < 2 ? "固定" : ""}`.trim();
        });
      }),
      ["見出し 固定", "見出し", "本文 固定"],
    );

    const wide = rootOf(page, "固定した列が広い");
    same("固定した列が半分を超えると、固定しない", (await pins(wide)).flat(), []);
    await wide.evaluate((e) => {
      e.parentElement.style.width = "30rem";
      e.querySelector("thead tr").cells[2].style.minWidth = "3rem";
    });
    await settle(page, 200);
    same("半分以下になると固定する", (await pins(wide))[1].length, 3);
  });

  await group(
    "Table の固定した列とフォーカス（390px）",
    async (page) => {
      const root = rootOf(page, "請求書");
      await scrollTo(page, root, 10_000);
      const place = () =>
        root.evaluate((e) => {
          const pinned = e.querySelector("thead tr").cells[1].getBoundingClientRect().right;
          const box = document.activeElement.getBoundingClientRect();
          return [box.left >= pinned - 1, box.right <= e.getBoundingClientRect().right + 1];
        });
      await root.getByRole("button", { name: "支払期限" }).focus();
      await settle(page, 200);
      same("固定した列の下に隠れない", await place(), [true, true]);
      await page.keyboard.press(`Shift+${tab}`);
      await settle(page, 200);
      same(
        "前の列に移っても隠れない",
        [await focused(page), await place()],
        ["請求日", [true, true]],
      );
      await scrollTo(page, root, 100);
      const checkbox = root.getByRole("checkbox").nth(3);
      // click() は、押す前に要素の位置までスクロールする
      const box = await checkbox.boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      same(
        "固定した Checkbox を押せて、位置も動かない",
        [await checkbox.isChecked(), await root.evaluate((e) => e.scrollLeft)],
        [true, 100],
      );
      await checkbox.press("Shift");
      await root.getByRole("checkbox").nth(4).focus();
      await settle(page, 200);
      same(
        "固定した Checkbox にフォーカスしても、表は動かない",
        await root.evaluate((e) => e.scrollLeft),
        100,
      );
    },
    {
      query: "page=invoices&design=hisui&theme=light",
      viewport: { width: 390, height: 844 },
      ready: ".invoices",
    },
  );

  /** 2 枚の画像で、色が違う画素の数。文字や角丸の縁は、描くたびに 1〜2 だけ変わることがある */
  const countDifferent = (page, images) =>
    page.evaluate(async (images) => {
      const [a, b] = await Promise.all(
        images.map(async (source) => {
          const image = new Image();
          image.src = `data:image/png;base64,${source}`;
          await image.decode();
          const canvas = Object.assign(document.createElement("canvas"), {
            width: image.width,
            height: image.height,
          });
          const context = canvas.getContext("2d");
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      return a.filter((value, index) => Math.abs(value - b[index]) > 8).length;
    }, images);

  // スクロールする前とあとで、固定した列の画素が同じなら、下を通る列が透けていない
  const themes = ["hisui", "kohaku", "template", "sample"].flatMap((design) =>
    ["light", "dark"].map((theme) => [design, theme]),
  );
  await Promise.all(
    themes.map(([design, theme]) =>
      group(
        `固定した列が透けない（${design} ${theme}）`,
        async (page) => {
          for (const name of ["列の固定（plain）", "列の固定（outline）"]) {
            const root = rootOf(page, name);
            await root.evaluate((e) =>
              window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 200),
            );
            const shot = async () => {
              const [box, width] = [
                await root.boundingBox(),
                await root.evaluate(
                  (e) =>
                    e.querySelector("thead tr").cells[1].getBoundingClientRect().right -
                    e.getBoundingClientRect().left,
                ),
              ];
              // 端の境目の線は除く
              return (
                await page.screenshot({
                  clip: { x: box.x, y: box.y, width: width - 6, height: box.height - 12 },
                })
              ).toString("base64");
            };
            for (const [state, row] of [
              ["通常・見出し・合計・選択中", null],
              ["ホバー中", 0],
              ["選択中のホバー", 1],
            ]) {
              const hover = async () => {
                if (row === null) await page.mouse.move(0, 0);
                else {
                  // hover() は、重ねる前に要素の位置までスクロールする
                  const { x, y } = await root
                    .locator("tbody tr")
                    .nth(row)
                    .locator("th")
                    .boundingBox();
                  await page.mouse.move(x + 5, y + 10);
                }
                await settle(page, 250);
              };
              await scrollTo(page, root, 0);
              await hover();
              const still = await shot();
              await scrollTo(page, root, 90);
              await hover();
              same(
                `${design} ${theme} ${name} ${state}`,
                await countDifferent(page, [still, await shot()]),
                0,
              );
            }
          }
        },
        { query: `design=${design}&theme=${theme}` },
      ),
    ),
  );
});
