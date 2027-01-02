// Empty の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/button.css";
import "@design-css/styles/empty.css";
import { mount } from "#lib";
import { Button } from "#ui/button";
import { Empty } from "#ui/empty";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { Parts, Plain } from "./scenes";

const style = (element) => getComputedStyle(element);

test("標準は点線の枠で、plain は枠も背景もない", async () => {
  const root = mount(() => (
    <div>
      <Parts />
      <Plain />
    </div>
  ));
  await expect.element(page.getByText("履歴はありません")).toBeVisible();
  const [outline, plain] = root.querySelectorAll('[data-part="root"][data-scope="empty"]');
  expect(style(outline).borderTopStyle).toBe("dashed");
  expect([style(plain).borderTopWidth, style(plain).backgroundColor]).toEqual([
    "0px",
    "rgba(0, 0, 0, 0)",
  ]);
  // Icon で包んだアイコンは、丸い面に合わせて大きくなる
  expect(outline.querySelector("svg").getBoundingClientRect().width).toBe(24);
});

test("390px の幅で、長い文字とボタンを折り返す", async () => {
  await page.viewport(390, 844);
  onTestFinished(() => page.viewport(1280, 900));
  mount(() => (
    <Empty.Root>
      <Empty.Title>{"expense-approval-route-for-the-tokyo-office".repeat(3)}</Empty.Title>
      <Empty.Description>{"Donaudampfschifffahrtsgesellschaft".repeat(3)}</Empty.Description>
      <Empty.Actions>
        <Button>検索条件をすべてクリア</Button>
        <Button>削除された申請を表示</Button>
      </Empty.Actions>
    </Empty.Root>
  ));
  const buttons = page.getByRole("button");
  await expect.element(buttons.first()).toBeVisible();
  expect(document.documentElement.scrollWidth).toBe(390);
  const [first, second] = buttons.elements().map((e) => e.getBoundingClientRect());
  expect(second.top).toBeGreaterThanOrEqual(first.bottom);
});
