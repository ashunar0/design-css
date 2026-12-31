// Table の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
// 色はデザインの CSS で決まる
import "../../designs/hisui.css";
import "@design-css/styles/table.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { measured, root } from "./helpers";
import { Empty, Wide } from "./scenes";

test("固定した列の下を通る列が、透けて見えない", async () => {
  // 画像を比べるので、背景の色をすぐに変え、角を丸めない
  const style = { "--ui-duration-fast": "0s", "--ui-radius-lg": "0", position: "relative" };
  for (const emphasis of ["plain", "outline"]) {
    document.body.replaceChildren();
    mount(() => (
      <div style={style} data-testid="area">
        <Wide emphasis={emphasis} />
        {/* 固定していない列と、固定した列の端の線を隠す */}
        <div
          data-testid="cover"
          style={{ position: "absolute", inset: 0, background: "white", pointerEvents: "none" }}
        />
      </div>
    ));
    await measured();
    root().style.scrollbarWidth = "none";
    // スクロールすると、固定した列の文字の縁の描き方が変わる。背景だけを比べる
    for (const { cells } of root().querySelectorAll("tr"))
      for (const cell of [...cells].slice(0, cells.length === 2 ? 1 : 2)) {
        cell.style.color = "transparent";
        cell.querySelector("input")?.remove();
      }
    const [, selected, normal] = [...root().querySelectorAll("tr")].map((row) => row.cells[1]);
    const area = page.getByTestId("area");
    const width =
      selected.getBoundingClientRect().right - area.element().getBoundingClientRect().left;
    page.getByTestId("cover").element().style.left = `${width - 4}px`;
    for (const [state, hovered] of [
      ["マウスを重ねない", document.querySelector("thead th")],
      ["選択中の行に重ねる", selected],
      ["ほかの行に重ねる", normal],
    ]) {
      await page.elementLocator(hovered).hover();
      const images = [];
      for (const left of [0, 160]) {
        root().scrollTo(left, 0);
        images.push(await page.screenshot({ element: area, base64: true, save: false }));
      }
      expect(images[0] === images[1], `${emphasis} ${state}`).toBe(true);
    }
  }
});

test("該当なしの文を、横にスクロールする表でも、見えている範囲の中央に表示する", async () => {
  await page.viewport(390, 844);
  mount(Empty);
  const offset = () => {
    const range = document.createRange();
    range.selectNodeContents(page.getByText("該当する請求書はありません").element());
    const text = range.getBoundingClientRect();
    const { left, right } = root().getBoundingClientRect();
    return Math.abs((text.left + text.right) / 2 - (left + right) / 2);
  };
  await expect.poll(() => root().scrollWidth > root().clientWidth).toBe(true);
  await expect.poll(offset).toBeLessThan(2);
  await page.viewport(1280, 900);
});
