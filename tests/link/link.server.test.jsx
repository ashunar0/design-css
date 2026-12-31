// Link と Card の asChild
import { Card } from "#ui/card";
import { Link } from "#ui/link";
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { classes, RouterLink } from "../html/router-link";

test("asChild では、子の要素と class を残して、見た目だけを渡す", () => {
  const body = parse(() => (
    <div>
      <Link asChild {...classes("slot")}>
        <RouterLink to="help" {...classes("child")}>
          ヘルプ
        </RouterLink>
      </Link>
      <Link asChild>
        <button type="button">再送信</button>
      </Link>
      <Card.Title asChild>
        <h2>請求書</h2>
      </Card.Title>
    </div>
  ));
  expect(
    [...body.firstElementChild.children].map((e) => [
      e.tagName,
      e.getAttribute("class"),
      e.dataset.scope,
      e.dataset.part,
    ]),
  ).toEqual([
    ["A", "slot child", "link", "root"],
    ["BUTTON", null, "link", "root"],
    ["H2", null, "card", "title"],
  ]);
});
