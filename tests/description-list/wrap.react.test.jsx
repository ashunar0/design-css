// 狭い幅での折り返し。CSS は React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/breadcrumbs.css";
import "@design-css/styles/description-list.css";
import { mount } from "#lib";
import { Breadcrumbs } from "#ui/breadcrumbs";
import { DescriptionList } from "#ui/description-list";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

const long = "2026-expense-approval-route-for-the-tokyo-office";

test("Breadcrumbs と DescriptionList は、狭い幅で折り返し、はみ出さない", async () => {
  mount(() => (
    <div style={{ width: "16rem" }}>
      <Breadcrumbs>
        <Breadcrumbs.Item href="#">ホーム</Breadcrumbs.Item>
        <Breadcrumbs.Item href="#">承認ルートの設定</Breadcrumbs.Item>
        <Breadcrumbs.Item current>{long}</Breadcrumbs.Item>
      </Breadcrumbs>
      <DescriptionList data-testid="list">
        <DescriptionList.Item term="申請者">山田 太郎</DescriptionList.Item>
        <DescriptionList.Item term={long}>{long}</DescriptionList.Item>
      </DescriptionList>
    </div>
  ));
  await expect.element(page.getByText("山田 太郎")).toBeVisible();
  const [nav, list] = [page.getByRole("navigation"), page.getByTestId("list")].map((e) =>
    e.element(),
  );
  for (const e of [nav, list, ...nav.querySelectorAll("li"), ...list.querySelectorAll("dt, dd")])
    expect(e.scrollWidth, e.textContent).toBeLessThanOrEqual(e.clientWidth);
  const tops = [...nav.querySelectorAll("li")].map((e) => e.offsetTop);
  expect(new Set(tops).size).toBeGreaterThan(1);
  // 値の左端はそろう
  const lefts = [...list.querySelectorAll("dd")].map((e) => e.offsetLeft);
  expect(lefts[0]).toBe(lefts[1]);
});
