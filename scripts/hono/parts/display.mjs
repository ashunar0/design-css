// Breadcrumbs・Timeline・Progress の操作。React 版の check:display・check:progress・check:short のうち、表示の切り替えに関わる項目
import { button } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  await group("Progress の短い書き方", "ProgressPairs", async (page) => {
    for (const pair of await page.locator("[data-pair]").all()) {
      // id は部品ごとに違うので、取り除く
      const [short, parts] = await pair.evaluate((e) =>
        [...e.children].map((side) => side.innerHTML.replace(/_r_\w+?_|:r\w+?:/g, "")),
      );
      equal(
        `${await pair.getAttribute("data-pair")}: 組み立てる書き方と同じ HTML`,
        [short.length > 50, short],
        [true, parts],
      );
    }
  });

  await group("Progress の値", "Behavior", async (page) => {
    const bar = page.getByRole("progressbar", { name: "送信中" });
    const root = bar.locator("..");
    /** 読み上げる値、表示する数字、棒の幅（%） */
    const state = () =>
      root.evaluate((e) => {
        const track = e.querySelector('[data-part="track"]');
        const { width } = track.firstElementChild.style;
        return [
          e.dataset.state,
          track.getAttribute("aria-valuenow"),
          track.getAttribute("aria-valuetext"),
          e.querySelector('[data-part="value-text"]').innerText,
          width,
        ];
      });
    equal("終わりがわからない処理", await state(), ["indeterminate", null, null, "", ""]);
    const colored = () =>
      page
        .getByRole("progressbar", { name: "色を変えた棒" })
        .evaluate((e) => [
          e.firstElementChild.style.width,
          e.firstElementChild.style.backgroundColor,
        ]);
    for (const [index, percent] of ["25%", "50%", "75%"].entries()) {
      await button(page, "進める").click();
      await soon(`${percent} に進む`, state, [
        "loading",
        `${index + 1}`,
        percent,
        percent,
        percent,
      ]);
    }
    equal("渡した style が残る", await colored(), ["75%", "red"]);
    await button(page, "進める").click();
    await soon("終わる", state, ["complete", "4", "100%", "100%", "100%"]);
    equal("渡した style が変わる", await colored(), ["100%", "green"]);
    await button(page, "接続し直す").click();
    await soon("終わりがわからない処理に戻る", state, ["indeterminate", null, null, "", ""]);
  });

  await group("Timeline と Breadcrumbs の切り替え", "Behavior", async (page) => {
    const steps = () =>
      page
        .locator('[data-scope="timeline"][data-part="item"]')
        .evaluateAll((all) => all.map((e) => [e.dataset.state, e.getAttribute("aria-current")]));
    const nav = page.getByRole("navigation", { name: "現在の位置" });
    equal("最初の段階", await steps(), [
      ["current", "step"],
      ["waiting", null],
      ["waiting", null],
    ]);
    equal(
      "現在のページはリンクにしない",
      [
        await nav.getByRole("link").count(),
        await nav.locator('[aria-current="page"]').allInnerTexts(),
      ],
      [0, ["ホーム"]],
    );
    await button(page, "承認する").click();
    await soon("次の段階に進む", steps, [
      ["done", null],
      ["current", "step"],
      ["waiting", null],
    ]);
    await soon(
      "現在のページが変わる",
      async () => [
        await nav.getByRole("link").allInnerTexts(),
        await nav.locator('[aria-current="page"]').allInnerTexts(),
      ],
      [["ホーム"], ["段階 1"]],
    );
  });
}
