// Timeline の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/timeline.css";
import { mount } from "#lib";
import { Timeline } from "#ui/timeline";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

test("丸の下端から次の丸の上端まで線を引き、最後の段階には引かない", async () => {
  mount(() => (
    <Timeline>
      <Timeline.Item state="done">申請</Timeline.Item>
      <Timeline.Item state="current">
        承認中
        <p>2 行目の説明</p>
      </Timeline.Item>
      <Timeline.Item>未着手</Timeline.Item>
    </Timeline>
  ));
  await expect.element(page.getByText("未着手")).toBeVisible();
  const items = page.getByRole("listitem").elements();
  const dots = items.map((e) => e.firstElementChild.getBoundingClientRect());
  const lines = items.map((item) => {
    const { content, top, height } = getComputedStyle(item, "::after");
    if (content === "none") return null;
    const start = item.getBoundingClientRect().top + Number.parseFloat(top);
    return [start, start + Number.parseFloat(height)];
  });
  expect(lines[2]).toBe(null);
  for (const index of [0, 1]) {
    expect(lines[index][0]).toBeCloseTo(dots[index].bottom, 0);
    expect(lines[index][1]).toBeCloseTo(dots[index + 1].top, 0);
  }
});
