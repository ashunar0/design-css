// エラーのある入力欄の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "@design-css/styles/field.css";
import "../../designs/kohaku.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Invalid } from "./scenes";

// 4b93d24: kohaku では輪が枠線に重なり、色も同じなので、フォーカスしても見た目が変わらなかった
test("kohaku でも、エラーのある入力欄の輪が、枠線の外に見える", async () => {
  mount(Invalid);
  await page.getByRole("textbox").click();
  const { outlineStyle, outlineWidth, outlineOffset, borderWidth } = getComputedStyle(
    page.getByRole("textbox").element(),
  );
  const [ring, offset, border] = [outlineWidth, outlineOffset, borderWidth].map(Number.parseFloat);
  expect(outlineStyle).toBe("solid");
  expect(border).toBeGreaterThan(0);
  expect(ring + offset).toBeGreaterThanOrEqual(border);
});
