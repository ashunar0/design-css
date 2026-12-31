// アプリで書いたリンクとボタンの、フォーカスの枠（page.css）。CSS だけなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/button.css";
import "@design-css/styles/input.css";
import { mount } from "#lib";
import { Button } from "#ui/button";
import { Input } from "#ui/input";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

const addStyle = (css) => {
  const style = document.createElement("style");
  style.textContent = css;
  return style;
};

test("アプリのリンクとボタンの枠を Button にそろえ、コンポーネントの枠は変えない", async () => {
  // Tailwind CSS の preflight は、Firefox でブラウザの標準の枠を指定する。page.css より先に読み込む
  document.head.prepend(addStyle("@layer base { :-moz-focusring { outline: auto; } }"));
  document.head.append(addStyle("@layer utilities { .own { outline-style: none; } }"));
  mount(() => (
    <div>
      <Button>保存</Button>
      <Input aria-label="名前" />
      <a href="#own">リンク</a>
      <button type="button">ボタン</button>
      <a href="#own" className="own">
        枠を消したリンク
      </a>
    </div>
  ));
  await expect.element(page.getByText("保存")).toBeVisible();
  // 最後の操作がキーボードなら、focus() で移っても :focus-visible になる
  await userEvent.keyboard("{Shift}");
  const ring = (locator) => {
    locator.element().focus();
    const { outlineStyle, outlineColor, outlineWidth, outlineOffset } = getComputedStyle(
      locator.element(),
    );
    return outlineStyle === "none"
      ? "none"
      : [outlineStyle, outlineColor, outlineWidth, outlineOffset].join(" ");
  };
  const parts = () => [ring(page.getByText("保存")), ring(page.getByRole("textbox"))];
  const before = parts();
  await import("../../packages/styles/page.css");

  expect(parts()).toEqual(before);
  expect(before[0]).toMatch(/^solid/);
  expect(ring(page.getByRole("link", { name: "リンク", exact: true }))).toBe(before[0]);
  expect(ring(page.getByRole("button", { name: "ボタン" }))).toBe(before[0]);
  expect(ring(page.getByRole("link", { name: "枠を消したリンク" }))).toBe("none");
});
