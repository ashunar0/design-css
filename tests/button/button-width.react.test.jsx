// Button の幅。CSS は React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/button.css";
import { mount } from "#lib";
import { Button } from "#ui/button";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

// 79d648c: 長い文と並べた狭い行で、ボタンが縮み、文字が折り返していた
test("幅の足りない行に置いても、縮まず、文字が折り返さない", async () => {
  mount(() => (
    <div>
      <Button>キャンセル</Button>
      <div style={{ display: "flex", width: "8rem" }}>
        <span>{"とても長い名前".repeat(5)}</span>
        <Button>キャンセル</Button>
      </div>
    </div>
  ));
  const buttons = page.getByRole("button");
  await expect.element(buttons.first()).toBeVisible();
  const [wide, narrow] = buttons.elements().map((e) => [e.offsetWidth, e.offsetHeight]);
  expect(narrow).toEqual(wide);
});
