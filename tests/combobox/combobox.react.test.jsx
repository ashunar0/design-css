// React 版と Hono 版で同じ、文字の比べ方と CSS。React 版だけで確認する
import "@design-css/styles/combobox.css";
import "../../designs/kohaku.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Combobox } from "#ui/combobox";
import { input, options, type } from "./actions";

const items = [
  { label: "ガス料金", value: "1", kana: "がすりょうきん" },
  { label: "カスタマー", value: "2", kana: "かすたまー" },
  { label: "Notion", value: "3", kana: "のーしょん" },
];

test("かなの種類・全角と半角・大文字と小文字を区別せず、よみがなでも検索する", async () => {
  mount(() => <Combobox aria-label="科目" items={items} keywords={(item) => item.kana} />);
  for (const [text, expected] of [
    ["りょうきん", ["ガス料金"]],
    ["リョウキン", ["ガス料金"]],
    ["ﾘｮｳ", ["ガス料金"]],
    ["NOTION", ["Notion"]],
    ["ｎｏｔ", ["Notion"]],
    ["のー", ["Notion"]],
    ["料", ["ガス料金"]],
    ["たまー", ["カスタマー"]],
    ["該当なし", []],
  ]) {
    await type(text, "科目");
    await expect.poll(options, { message: text }).toEqual(expected);
  }
});

test("一覧の幅が入力欄とそろい、囲んだ範囲のテーマの色になる", async () => {
  mount(() => (
    <div data-theme="dark" style={{ width: 300 }}>
      <Combobox aria-label="科目" items={items} />
    </div>
  ));
  await input("科目").click();
  const list = page.getByRole("listbox");
  await expect.element(list).toBeVisible();
  const control = document.querySelector('[data-part="control"]');
  const width = (element) => element.getBoundingClientRect().width;
  await expect.poll(() => width(list.element()) - width(control)).toBeCloseTo(0, 0);
  const color = (element) => getComputedStyle(element).backgroundColor;
  // 最前面に表示しても、ページ全体のテーマではなく、囲んだ範囲のテーマになる
  expect(color(list.element())).toBe(color(input("科目").element()));
  const outside = getComputedStyle(document.documentElement);
  expect(color(list.element())).not.toBe(outside.getPropertyValue("--ui-color-surface"));
  expect(getComputedStyle(list.element()).colorScheme).toBe("dark");
});
