// Timeline の、読み上げに渡す内容
import { Timeline } from "#ui/timeline";
import { expect, test } from "vitest";
import { parse } from "../html/parse";

test("進行中の段階を伝え、丸は読み上げない", () => {
  const body = parse(() => (
    <Timeline>
      <Timeline.Item state="done">申請</Timeline.Item>
      <Timeline.Item state="current">承認中</Timeline.Item>
      <Timeline.Item>未着手</Timeline.Item>
    </Timeline>
  ));
  const items = [...body.querySelectorAll("ol > li")];
  expect(items.map((e) => e.getAttribute("aria-current"))).toEqual([null, "step", null]);
  expect(items.map((e) => e.firstElementChild.getAttribute("aria-hidden"))).toEqual(
    items.map(() => "true"),
  );
});
