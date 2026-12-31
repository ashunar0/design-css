import { expect } from "vitest";

/**
 * signal の値を変え、表示が expected になることと、コンポーネントを描き直していないことを確認する
 * @param added 増えた分として、新しく描くコンポーネント
 */
export async function change(update, state, expected, added = []) {
  window.renderNames = [];
  await update();
  await expect.poll(state).toEqual(expected);
  expect(window.renderNames.filter((name) => !added.includes(name))).toEqual([]);
}
