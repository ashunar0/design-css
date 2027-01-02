// signal で開閉や名前を変えても、コンポーネントを描き直さない。最前面への表示は happy-dom で再現できない
import "@design-css/styles/accordion.css";
import "@design-css/styles/app-shell.css";
import "@design-css/styles/collapsible.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/drawer.css";
import "@design-css/styles/hover-card.css";
import "@design-css/styles/popover.css";
import "@design-css/styles/toast.css";
import "@design-css/styles/tooltip.css";
import { mount } from "#lib";
import { Accordion } from "#ui/accordion";
import { AppShell } from "#ui/app-shell";
import { Collapsible } from "#ui/collapsible";
import { Dialog } from "#ui/dialog";
import { Drawer } from "#ui/drawer";
import { HoverCard } from "#ui/hover-card";
import { Popover } from "#ui/popover";
import { Toaster, toaster } from "#ui/toast";
import { Tooltip } from "#ui/tooltip";
import { signal } from "hono/jsx/signal";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { change } from "./change";

/** 開閉を持つ signal と、コンポーネントに渡す props */
function control() {
  const open = signal(false);
  return [open, { open, onOpenChange: (details) => (open.value = details.open) }];
}
const opened = () => document.querySelectorAll("dialog:is([open], :popover-open)").length;

test.each([
  ["Dialog", Dialog],
  ["Drawer", Drawer],
])("%s の開閉", async (_, Part) => {
  const [open, props] = control();
  mount(() => (
    <Part.Root {...props}>
      <Part.Trigger>編集</Part.Trigger>
      <Part.Content>
        <Part.Title>編集</Part.Title>
        <Part.CloseButton />
      </Part.Content>
    </Part.Root>
  ));
  await change(() => (open.value = true), opened, 1);
  await change(() => userEvent.keyboard("{Escape}"), opened, 0);
  await change(() => page.getByRole("button", { name: "編集" }).click(), opened, 1);
  await change(() => page.getByRole("button", { name: "閉じる" }).click(), opened, 0);
  expect(open.value).toBe(false);
});

test("Popover の開閉と、位置の基準", async () => {
  const [open, props] = control();
  const anchor = signal(null);
  mount(() => (
    <main style={{ display: "flex", gap: "20rem" }}>
      <button>左</button>
      <button>右</button>
      <Popover.Root {...props} anchor={anchor} positioning={{ placement: "bottom-start" }}>
        <Popover.Content aria-label="詳細">中身</Popover.Content>
      </Popover.Root>
    </main>
  ));
  const right = page.getByRole("button", { name: "右" }).element();
  const isUnderRight = () => {
    const content = document.querySelector("dialog:popover-open");
    const gap = content?.getBoundingClientRect().left - right.getBoundingClientRect().left;
    return Math.abs(gap) < 1;
  };
  const openAtRight = () => {
    anchor.value = right;
    open.value = true;
  };
  await change(openAtRight, isUnderRight, true);
  await change(() => userEvent.keyboard("{Escape}"), opened, 0);
  expect(open.value).toBe(false);
});

test("Tooltip の開閉と disabled", async () => {
  const [open, props] = control();
  const disabled = signal(false);
  mount(() => (
    <main style={{ padding: "6rem" }}>
      <Tooltip.Root {...props} disabled={disabled}>
        <Tooltip.Trigger>承認</Tooltip.Trigger>
        <Tooltip.Content>申請者に通知されます。</Tooltip.Content>
      </Tooltip.Root>
    </main>
  ));
  const shown = () => document.querySelectorAll('[role="tooltip"]:popover-open').length;
  await change(() => (open.value = true), shown, 1);
  await change(() => (disabled.value = true), shown, 0);
  expect(open.value).toBe(false);
});

test("Toaster の名前", async () => {
  const [label, closeLabel] = [signal("通知"), signal("閉じる")];
  mount(() => <Toaster label={label} closeLabel={closeLabel} />);
  onTestFinished(() => toaster.remove());
  toaster.create({ title: "保存しました", duration: Infinity });
  const root = page.getByRole("status");
  await expect.element(root).toHaveAttribute("data-mounted");
  const names = () => [
    document.querySelector('[role="region"]').getAttribute("aria-label"),
    root.element().querySelector("button").getAttribute("aria-label"),
  ];
  expect(names()).toEqual(["通知", "閉じる"]);
  await change(() => (label.value = "お知らせ"), names, ["お知らせ", "閉じる"]);
  // 名前の付いたボタンだけを描き直す。通知は描き直さない
  closeLabel.value = "消す";
  await expect.poll(names).toEqual(["お知らせ", "消す"]);
});

test("Collapsible の開閉と disabled", async () => {
  const [open, props] = control();
  const disabled = signal(false);
  mount(() => (
    <Collapsible.Root {...props} disabled={disabled}>
      <Collapsible.Trigger>詳細条件</Collapsible.Trigger>
      <Collapsible.Content>中身</Collapsible.Content>
    </Collapsible.Root>
  ));
  const isOpen = () => document.querySelector("details").open;
  const isDisabled = () => document.querySelector("summary").getAttribute("aria-disabled");
  await expect.poll(isOpen).toBe(false);
  await change(() => (open.value = true), isOpen, true);
  await change(() => page.getByText("詳細条件").click(), isOpen, false);
  expect(open.value).toBe(false);
  await change(() => (disabled.value = true), isDisabled, "true");
});

test("Accordion の value", async () => {
  const value = signal(["A"]);
  mount(() => (
    <Accordion.Root value={value} onValueChange={(details) => (value.value = details.value)}>
      {["A", "B"].map((name) => (
        <Accordion.Item key={name} value={name}>
          <Accordion.ItemTrigger>見出し {name}</Accordion.ItemTrigger>
          <Accordion.ItemContent>中身 {name}</Accordion.ItemContent>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  ));
  const state = () => [...document.querySelectorAll("details")].map((e) => e.open);
  await expect.poll(state).toEqual([true, false]);
  await change(() => (value.value = ["B"]), state, [false, true]);
  await change(() => page.getByText("見出し A").click(), state, [true, false]);
  expect(value.value).toEqual(["A"]);
});

test("HoverCard の開閉", async () => {
  const [open, props] = control();
  mount(() => (
    <HoverCard.Root {...props}>
      <HoverCard.Trigger href="#">取引先</HoverCard.Trigger>
      <HoverCard.Content>詳細</HoverCard.Content>
    </HoverCard.Root>
  ));
  const shown = () => document.querySelectorAll(":popover-open").length;
  await change(() => (open.value = true), shown, 1);
  await change(() => userEvent.keyboard("{Escape}"), shown, 0);
  expect(open.value).toBe(false);
});

test("AppShell のサイドバーの開閉", async () => {
  await page.viewport(390, 800);
  onTestFinished(() => page.viewport(1280, 900));
  const [open, props] = control();
  mount(() => (
    <AppShell.Root sidebarDrawer sidebarOpen={props.open} onSidebarOpenChange={props.onOpenChange}>
      <AppShell.Sidebar>
        <AppShell.SidebarCloseTrigger>閉じる</AppShell.SidebarCloseTrigger>
      </AppShell.Sidebar>
      <AppShell.SidebarTrigger>メニュー</AppShell.SidebarTrigger>
    </AppShell.Root>
  ));
  const state = () => {
    const content = document.querySelector("dialog");
    return [content.open, content.getAttribute("role"), content.getAttribute("aria-label")];
  };
  await expect.poll(state).toEqual([false, "none", null]);
  await change(() => (open.value = true), state, [true, null, "メニュー"]);
  await change(() => page.getByText("閉じる").click(), state, [false, "none", null]);
  expect(open.value).toBe(false);
});
