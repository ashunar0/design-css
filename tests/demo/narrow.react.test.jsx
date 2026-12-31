// 確認画面を、スマートフォンの幅で開く。警告とエラーが出ないことは、tests/lib/setup.js が確認する
import "@design-css/styles/styles.css";
import "../../demo/demo.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { App } from "../../demo/app";
import { applyDesign, designs } from "../../demo/design";

test("すべてのコンポーネントが、390px の幅で横にはみ出さない", async () => {
  await page.viewport(390, 844);
  applyDesign("template", "light");
  mount(() => <App initialPage="parts" initialDesign="template" initialTheme="light" />);
  for (const design of Object.keys(designs)) {
    applyDesign(design, "light");
    await expect.poll(() => document.documentElement.scrollWidth, design).toBe(390);
  }
  await page.viewport(1280, 900);
});
