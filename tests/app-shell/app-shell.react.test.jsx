// AppShell と Sidebar の配置。CSS は React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/app-shell.css";
import "@design-css/styles/sidebar.css";
import { mount } from "#lib";
import { AppShell } from "#ui/app-shell";
import { Sidebar } from "#ui/sidebar";
import { VisuallyHidden } from "#ui/visually-hidden";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

const Shell = () => (
  <AppShell.Root data-testid="shell">
    <AppShell.Sidebar>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton href="#">
              <Sidebar.MenuLabel>{"契約の更新について".repeat(5)}</Sidebar.MenuLabel>
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Group>
      </Sidebar.Content>
    </AppShell.Sidebar>
    <AppShell.Main>
      <AppShell.Body data-testid="body">
        <div style={{ height: "2000px" }} />
        <VisuallyHidden>読み上げだけの文</VisuallyHidden>
      </AppShell.Body>
      <input aria-label="メッセージ" />
    </AppShell.Main>
    <AppShell.Panel aria-label="スレッド">スレッドの内容</AppShell.Panel>
  </AppShell.Root>
);

test("本文だけがスクロールし、長い名前で列が広がらず、狭い画面では右の欄を本文の場所に表示する", async () => {
  mount(Shell);
  const [shell, body] = ["shell", "body"].map((id) => page.getByTestId(id));
  await expect.element(shell).toBeVisible();
  const input = page.getByRole("textbox").element();
  const before = input.getBoundingClientRect().bottom;
  body.element().scrollTo(0, 500);
  expect(body.element().scrollTop).toBe(500);
  expect(input.getBoundingClientRect().bottom).toBe(before);
  expect(before).toBeLessThanOrEqual(innerHeight);
  expect(shell.element().scrollHeight).toBe(shell.element().clientHeight);

  const panel = page.getByRole("complementary", { name: "スレッド" });
  const columns = () => [...shell.element().children].map((e) => e.offsetWidth);
  expect(columns()).toEqual([256, innerWidth - 256 - 384, 384]);
  const label = document.querySelector('[data-part="menu-label"]');
  expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);

  await page.viewport(1000, 900);
  await expect.element(body).not.toBeVisible();
  await expect.element(panel).toBeVisible();
  expect(columns()).toEqual([256, 0, 1000 - 256]);
  await page.viewport(1280, 900);
});
