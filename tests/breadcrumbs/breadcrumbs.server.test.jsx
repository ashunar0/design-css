// Breadcrumbs の、リンクと現在のページ
import { Breadcrumbs } from "#ui/breadcrumbs";
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { RouterLink } from "../html/router-link";

test("途中のページはリンクにし、現在のページは文字にする。ルーターの Link も渡せる", () => {
  const body = parse(() => (
    <Breadcrumbs>
      <Breadcrumbs.Item href="/">ホーム</Breadcrumbs.Item>
      <Breadcrumbs.Item>
        <Breadcrumbs.Link asChild>
          <RouterLink to="expenses">経費申請</RouterLink>
        </Breadcrumbs.Link>
      </Breadcrumbs.Item>
      <Breadcrumbs.Item current>EX-1042</Breadcrumbs.Item>
    </Breadcrumbs>
  ));
  expect(body.querySelector("nav").getAttribute("aria-label")).toBe("現在の位置");
  expect(
    [...body.querySelectorAll("nav > ol > li > *")].map((e) => [
      e.tagName,
      e.textContent,
      e.getAttribute("href"),
      e.getAttribute("aria-current"),
      e.dataset.part,
    ]),
  ).toEqual([
    ["A", "ホーム", "/", null, "link"],
    ["A", "経費申請", "#expenses", null, "link"],
    ["SPAN", "EX-1042", null, "page", "current-link"],
  ]);
});
