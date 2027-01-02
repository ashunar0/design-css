// TreeView の行の幅と、長い名前の表示
import "@design-css/styles/tree-view.css";
import { mount } from "#lib";
import { TreeView } from "#ui/tree-view";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Rename } from "./scenes";

const long = "very-long-component-file-name-that-never-fits.test.tsx";
const items = [
  {
    label: "src",
    value: "src",
    children: [
      {
        label: "components",
        value: "components",
        children: [
          { label: "ui", value: "ui", children: [{ label: long, value: "long" }] },
          { label: "card.tsx", value: "card" },
        ],
      },
    ],
  },
  { label: "package.json", value: "package" },
];
const Files = ({ width }) => (
  <div style={{ width }}>
    <TreeView
      items={items}
      aria-label="ファイル"
      defaultExpandedValue={["src", "components", "ui"]}
      defaultSelectedValue={["long"]}
    />
  </div>
);

const tree = () => document.querySelector('[role="tree"]');
const rows = () => [
  ...document.querySelectorAll('[data-part="branch-control"], [data-part="item"]'),
];
const right = (element) => Math.round(element.getBoundingClientRect().right);
const ready = () => expect.element(page.getByText("package.json")).toBeVisible();

test("狭い幅で横にスクロールしても、どの階層の行も右端までそろい、名前がはみ出さない", async () => {
  mount(() => <Files width="160px" />);
  await ready();
  const { scrollWidth, clientWidth } = tree();
  expect(scrollWidth).toBeGreaterThan(clientWidth);
  tree().scrollLeft = scrollWidth;
  const edge = right(tree());
  expect(rows().map(right)).toEqual(rows().map(() => edge));
  for (const row of rows()) expect(right(row.lastElementChild)).toBeLessThan(edge);
  // 名前の長さではなく、階層の深さに合わせて広がる
  expect(scrollWidth).toBeLessThan(240);
});

test("幅が足りれば横にスクロールせず、長い名前は 1 行で省略する", async () => {
  mount(() => <Files width="300px" />);
  await ready();
  expect(tree().scrollWidth).toBe(tree().clientWidth);
  expect(rows().map(right)).toEqual(rows().map(() => right(tree())));
  const heights = new Set(rows().map((row) => row.offsetHeight));
  expect(heights).toEqual(new Set([rows()[0].offsetHeight]));
  const name = page.getByText(long).element();
  expect(name.offsetHeight).toBe(page.getByText("card.tsx").element().offsetHeight);
});

test("中身に合わせて幅を決める場所では、長い名前も省略しない", async () => {
  mount(() => <Files width="max-content" />);
  await ready();
  const name = page.getByText(long).element();
  const range = document.createRange();
  range.selectNodeContents(name);
  expect(Math.round(range.getBoundingClientRect().width)).toBeGreaterThan(200);
  expect(right(name)).toBeGreaterThanOrEqual(Math.round(range.getBoundingClientRect().right));
});

test("名前の変更中の入力欄も、行からはみ出さない", async () => {
  mount(() => (
    <div style={{ width: "100px" }}>
      <Rename />
    </div>
  ));
  await expect.element(page.getByText("見積書")).toBeVisible();
  const before = tree().scrollWidth;
  rows()[0].focus();
  await userEvent.keyboard("{F2}");
  const input = page.getByRole("textbox").first();
  await expect.element(input).toHaveFocus();
  expect(tree().scrollWidth).toBe(before);
  tree().scrollLeft = before;
  for (const row of rows()) expect(right(row)).toBe(right(tree()));
  expect(right(input.element())).toBeLessThan(right(rows()[0]));
});
