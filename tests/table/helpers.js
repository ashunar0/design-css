// 固定した列の位置を調べる
import { expect } from "vitest";

export const root = () => document.querySelector('[data-scope="table"][data-part="root"]');

/**
 * 行ごとの、固定したセルの左端の位置。table.tsx が固定する位置と同じく、端数を切り捨てる。
 * スクロールする前は、列の幅の端数が付いた位置にある。0.01 は、小数の計算の誤差の分
 */
export const pins = () => {
  const left = root().getBoundingClientRect().left + root().clientLeft;
  return [...root().querySelectorAll("tr")].map((row) =>
    [...row.cells]
      .filter((cell) => getComputedStyle(cell).position === "sticky")
      .map((cell) => Math.floor(cell.getBoundingClientRect().left - left + 0.01)),
  );
};

/** 列の幅の計測が終わるまで待つ */
export const measured = () =>
  expect.poll(() => root()?.style.getPropertyValue("--ui-table-pin-2")).toMatch(/px/);

/** 1 列目の幅。2 列目の位置と同じになる */
export const firstWidth = () =>
  Math.floor(root().querySelector("th").getBoundingClientRect().width);

/** 左の 2 列が固定されたときの位置。合計の行は、2 列にまたがる 1 つのセル */
export const twoColumns = () => {
  const row = [0, firstWidth()];
  return [row, row, row, row, [0]];
};

/** 次の描画のあとまで待つ */
export const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
