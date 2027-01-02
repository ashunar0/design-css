// Collapsible の操作
import "@design-css/styles/collapsible.css";
import { mount } from "#lib";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Basic, Controlled, States, WithLink } from "./scenes";

const trigger = (name) => page.getByText(name, { exact: true });
const details = (name) => trigger(name).element().closest("details");
const isOpen = (name) => details(name).open;
/** 続けて変わることがないか、少し待って確認する */
const settle = () => new Promise((resolve) => setTimeout(resolve, 300));
const goTo = (hash) => {
  onTestFinished(() => history.replaceState(null, "", location.pathname + location.search));
  location.hash = hash;
};

test("マウスで開閉する", async () => {
  mount(Basic);
  const inside = page.getByText("申請者と申請日");
  await expect.element(inside).not.toBeVisible();
  await trigger("詳細条件").click();
  await expect.element(inside).toBeVisible();
  expect(isOpen("詳細条件")).toBe(true);
  await trigger("詳細条件").click();
  await expect.element(inside).not.toBeVisible();
  await settle();
  expect(isOpen("詳細条件")).toBe(false);
});

test.each(["{Enter}", " "])("キーボード（%s）で開閉し、フォーカスが行に残る", async (key) => {
  mount(Basic);
  await expect.element(trigger("詳細条件")).toBeVisible();
  const summary = trigger("詳細条件").element();
  summary.focus();
  await userEvent.keyboard(key);
  await expect.poll(() => isOpen("詳細条件")).toBe(true);
  expect(document.activeElement).toBe(summary);
  await userEvent.keyboard(key);
  await expect.poll(() => isOpen("詳細条件")).toBe(false);
});

test("閉じている間は、中の入力欄にフォーカスが移らない。入力した値は残る", async () => {
  mount(() => (
    <div>
      <Basic />
      <input aria-label="次の欄" />
    </div>
  ));
  await trigger("詳細条件").click();
  const input = page.getByRole("textbox", { name: "申請者" });
  await input.fill("佐藤");
  await trigger("詳細条件").click();
  await expect.poll(() => isOpen("詳細条件")).toBe(false);
  await settle();
  trigger("詳細条件").element().focus();
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement.ariaLabel).toBe("次の欄");
  await trigger("詳細条件").click();
  await expect.element(input).toHaveValue("佐藤");
});

test("無効では、マウスでもリンクでの移動でも開かない", async () => {
  mount(States);
  await expect.element(trigger("開いた状態")).toBeVisible();
  expect(isOpen("開いた状態")).toBe(true);
  trigger("無効").element().click();
  await settle();
  expect(isOpen("無効")).toBe(false);
  details("無効").open = true;
  await expect.poll(() => isOpen("無効")).toBe(false);
});

test("閉じた内容へリンクで移動すると開き、続けて閉じられる", async () => {
  mount(Basic);
  await expect.element(trigger("詳細条件")).toBeVisible();
  goTo("inside");
  await expect.poll(() => isOpen("詳細条件")).toBe(true);
  await settle();
  await trigger("詳細条件").click();
  await expect.poll(() => isOpen("詳細条件")).toBe(false);
});

test("open を外から変えられ、受け取らない場合は開かない", async () => {
  mount(Controlled);
  await page.getByRole("button", { name: "外のボタン" }).click();
  await expect.poll(() => isOpen("連動")).toBe(true);
  await trigger("連動").click();
  await expect.poll(() => isOpen("連動")).toBe(false);

  const calls = () => document.querySelector("output").textContent;
  await trigger("固定").click();
  await expect.poll(calls).toBe("1");
  expect(isOpen("固定")).toBe(false);
  // ブラウザが直接開いた場合も、知らせてから閉じる。断り続けても止まらない
  for (const count of ["2", "3"]) {
    details("固定").open = true;
    await expect.poll(calls).toBe(count);
    await expect.poll(() => isOpen("固定")).toBe(false);
  }
  await settle();
  expect(calls()).toBe("3");
});

test("行の中のリンクを押しても、開閉しない", async () => {
  mount(WithLink);
  onTestFinished(() => history.replaceState(null, "", location.pathname + location.search));
  await page.getByRole("link", { name: "ご利用ガイド" }).click();
  await expect.poll(() => location.hash).toBe("#guide");
  await settle();
  expect(document.querySelector("details").open).toBe(false);
  await page.elementLocator(document.querySelector("summary")).click({ position: { x: 4, y: 8 } });
  await expect.poll(() => document.querySelector("details").open).toBe(true);
});
