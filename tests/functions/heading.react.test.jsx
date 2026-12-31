// いま読んでいる見出し。React を使わない共通の関数なので、1 回だけ動かす
import { expect, onTestFinished, test } from "vitest";
import { trackHeading } from "../../packages/core/src/functions/heading";

/** 見出しと、その下の本文の高さを並べる */
const show = (heights, style = "") => {
  document.body.innerHTML = `<div style="${style}">${heights
    .map(
      (height, i) =>
        `<h2 style="margin: 0; height: 20px">${i}</h2><div style="height: ${height}px"></div>`,
    )
    .join("")}</div>`;
  return document.body.firstElementChild;
};
/** 見出しが変わるたびに記録する */
const track = (options) => {
  const seen = [];
  const headings = [...document.querySelectorAll("h2")];
  const stop = trackHeading(headings, ({ textContent }) => seen.push(textContent), options);
  onTestFinished(stop);
  return { seen, stop };
};

test("枠の中では、基準の位置に来た見出しに変わる。スクロールせずに位置が変わっても気づく", async () => {
  const root = show([400, 400, 40], "position: relative; height: 300px; overflow: auto");
  const { seen } = track({ root, line: 60 });
  expect(seen).toEqual(["0"]);
  // 下端では、上まで来ない短い見出しでも、最後のものにする。
  // 2 つ目の見出しは 420px の位置にある。1px 未満の端数のために、1px の余裕がある
  for (const [top, expected] of [
    [359, "1"],
    [357, "0"],
    [9999, "2"],
  ]) {
    root.scrollTop = top;
    await expect.poll(() => seen.at(-1)).toBe(expected);
  }
  root.scrollTop = 0;
  await expect.poll(() => seen.at(-1)).toBe("0");
  // 画像の読み込みなどで、上の本文の高さが変わった場合。30px では、見出しが基準の線をまたぐ
  for (const [height, expected] of [
    [30, "1"],
    [400, "0"],
    [10, "1"],
  ]) {
    root.querySelector("div").style.height = `${height}px`;
    await expect.poll(() => seen.at(-1)).toBe(expected);
  }
  expect(seen).toEqual(["0", "1", "0", "2", "0", "1", "0", "1"]);
});

test("ページ全体では、スクロールしない画面を下端とみなさない。終了すると知らせない", async () => {
  show([150, 150, 150]);
  expect(track().seen).toEqual(["0"]);

  show([1000, 1000, 10]);
  const { seen, stop } = track();
  document.querySelectorAll("h2")[1].scrollIntoView();
  await expect.poll(() => seen).toEqual(["0", "1"]);
  scrollTo(0, 99_999);
  await expect.poll(() => seen).toEqual(["0", "1", "2"]);

  stop();
  const after = track();
  scrollTo(0, 0);
  await expect.poll(() => after.seen).toEqual(["2", "0"]);
  expect(seen).toEqual(["0", "1", "2"]);
});
