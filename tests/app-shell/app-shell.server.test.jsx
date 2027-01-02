// sidebarDrawer を指定しない AppShell の HTML は、公開したときから変えない
import { toHtml } from "#server";
import { AppShell } from "#ui/app-shell";
import { expect, test } from "vitest";

test("sidebarDrawer を指定しなければ、左の欄の中に要素を足さない", () => {
  const html = toHtml(() => (
    <AppShell.Root>
      <AppShell.Sidebar>メニュー</AppShell.Sidebar>
      <AppShell.Main>本文</AppShell.Main>
    </AppShell.Root>
  ));
  expect(html).toBe(
    '<div data-scope="app-shell" data-part="root">' +
      '<aside data-scope="app-shell" data-part="sidebar">メニュー</aside>' +
      '<main data-scope="app-shell" data-part="main">本文</main></div>',
  );
});
