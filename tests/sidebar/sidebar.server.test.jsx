// Sidebar の、読み上げに渡す内容
import { Sidebar } from "#ui/sidebar";
import { expect, test } from "vitest";
import { parse } from "../html/parse";
import { RouterLink } from "../html/router-link";

test("見出しを一覧の名前にし、未読を伝え、ルーターの Link が付けた aria-current を残す", () => {
  const body = parse(() => (
    <Sidebar.Content>
      <Sidebar.Group label="チャンネル">
        <Sidebar.MenuItem>
          <Sidebar.MenuButton href="#home" current>
            ホーム
          </Sidebar.MenuButton>
        </Sidebar.MenuItem>
        <Sidebar.MenuItem>
          <Sidebar.MenuButton asChild unread>
            <RouterLink to="invoices" aria-current="page">
              請求
            </RouterLink>
          </Sidebar.MenuButton>
        </Sidebar.MenuItem>
        <Sidebar.MenuItem>
          <Sidebar.MenuButton href="#search">検索</Sidebar.MenuButton>
        </Sidebar.MenuItem>
      </Sidebar.Group>
    </Sidebar.Content>
  ));
  const list = body.querySelector("nav ul");
  expect(body.querySelector("h2").id).toBe(list.getAttribute("aria-labelledby"));
  expect(
    [...list.querySelectorAll("a")].map((e) => [
      e.textContent,
      e.getAttribute("aria-current"),
      e.getAttribute("aria-description"),
    ]),
  ).toEqual([
    ["ホーム", "page", null],
    ["請求", "page", "未読あり"],
    ["検索", null, null],
  ]);
});
