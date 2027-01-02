// Heading の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/heading.css";
import "@design-css/styles/button.css";
import { mount } from "#lib";
import { Button } from "#ui/button";
import { Heading } from "#ui/heading";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { Levels, Sizes } from "./scenes";

const look = (element) => {
  const { fontSize, fontWeight, margin } = getComputedStyle(element);
  return [fontSize, fontWeight, margin].join(" ");
};
const looks = () => [...document.querySelectorAll('[data-scope="heading"]')].map(look);

test("大きさは 3 段階で、外側の余白がない", async () => {
  mount(Sizes);
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(looks()).toEqual(["24px 600 0px", "20px 600 0px", "20px 600 0px", "16px 600 0px"]);
});

test("レベルを変えても、見た目は変わらない", async () => {
  mount(Levels);
  await expect.element(page.getByRole("heading", { level: 6 })).toBeVisible();
  expect(looks()).toEqual(Array(6).fill("20px 600 0px"));
});

test("大きさは、変数で 1 つずつ変えられる", async () => {
  mount(() => (
    <div style={{ "--ui-heading-size-lg": "40px", "--ui-heading-size-sm": "14px" }}>
      <Sizes />
    </div>
  ));
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(looks().map((text) => text.split(" ")[0])).toEqual(["40px", "20px", "20px", "14px"]);
});

test("390px の幅で、長い日本語と英単語を折り返し、横に並べたボタンを押し出さない", async () => {
  await page.viewport(390, 844);
  onTestFinished(() => page.viewport(1280, 900));
  mount(() => (
    <div>
      <Heading size="lg">{"大阪支社の取引先訪問にかかった交通費と宿泊費の申請".repeat(2)}</Heading>
      <Heading>{"expense-approval-route-for-the-tokyo-office".repeat(2)}</Heading>
      <div style={{ display: "flex" }}>
        <Heading size="lg">{"Donaudampfschifffahrtsgesellschaft".repeat(2)}</Heading>
        <Button>編集</Button>
      </div>
    </div>
  ));
  await expect.element(page.getByRole("button")).toBeVisible();
  expect(document.documentElement.scrollWidth).toBe(390);
  for (const heading of document.querySelectorAll('[data-scope="heading"]')) {
    const { fontSize } = getComputedStyle(heading);
    expect(heading.scrollWidth, heading.textContent).toBeLessThanOrEqual(heading.clientWidth);
    // 2 行以上になっている
    expect(heading.offsetHeight).toBeGreaterThan(Number.parseFloat(fontSize) * 2);
  }
});
