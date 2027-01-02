// Accordion の操作
import "@design-css/styles/accordion.css";
import { mount } from "#lib";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Controlled, Disabled, Multiple, Nested, Single, TooMany } from "./scenes";

const trigger = (name) => page.getByText(`見出し ${name}`, { exact: true });
const details = (name) => trigger(name).element().closest("details");
const opened = () =>
  [...document.querySelectorAll("details")]
    .filter((e) => e.open)
    .map((e) => e.querySelector("summary").textContent.at(-1))
    .join("");
const settle = () => new Promise((resolve) => setTimeout(resolve, 300));
const log = () => document.querySelector("output").textContent;

test("標準では、1 つ開くとほかが閉じる。もう一度押すと、すべて閉じる", async () => {
  mount(Single);
  await expect.element(page.getByText("中身 A")).toBeVisible();
  await trigger("B").click();
  await expect.element(page.getByText("中身 B")).toBeVisible();
  await expect.element(page.getByText("中身 A")).not.toBeVisible();
  await settle();
  expect(opened()).toBe("B");
  await trigger("B").click();
  await settle();
  expect(opened()).toBe("");
});

test("multiple では、ほかの項目が閉じない", async () => {
  mount(Multiple);
  await trigger("C").click();
  await trigger("B").click();
  await settle();
  expect(opened()).toBe("ABC");
  await trigger("A").click();
  await settle();
  expect(opened()).toBe("BC");
});

test("Tab で見出しを順に移り、Enter と Space で開閉する。無効の項目は飛ばす", async () => {
  mount(() => (
    <main>
      <Single />
      <input aria-label="次の欄" />
    </main>
  ));
  await expect.element(trigger("A")).toBeVisible();
  trigger("A").element().focus();
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(trigger("B").element());
  await userEvent.keyboard("{Enter}");
  await expect.poll(opened).toBe("B");
  await userEvent.keyboard(" ");
  await expect.poll(opened).toBe("");
  await userEvent.keyboard("{Tab}");
  // Safari の標準の設定では、Tab でボタンに移らないので、入力欄を置く
  expect(document.activeElement.ariaLabel).toBe("次の欄");
});

test("無効の項目は開かない", async () => {
  mount(Single);
  await expect.element(trigger("C")).toBeVisible();
  trigger("C").element().click();
  details("C").open = true;
  await settle();
  // ブラウザは C を開くときに A を閉じる。C を断ったら、A が元に戻る
  expect(opened()).toBe("A");
});

test("Root の disabled では、どの項目も開かない", async () => {
  mount(Disabled);
  await expect.element(trigger("A")).toBeVisible();
  for (const name of ["A", "B", "C"]) trigger(name).element().click();
  details("B").open = true;
  await settle();
  expect(opened()).toBe("");
});

test("1 つだけ開く場合に 2 つ渡しても、開閉を繰り返さない", async () => {
  mount(TooMany);
  await settle();
  expect(opened()).toBe("B");
  let toggles = 0;
  for (const element of document.querySelectorAll("details"))
    element.addEventListener("toggle", () => toggles++);
  await settle();
  expect(toggles).toBe(0);
});

test("value を外から変えられ、受け取らない値には変わらない", async () => {
  mount(Controlled);
  await page.getByRole("button", { name: "B を開く" }).click();
  await expect.poll(opened).toBe("B");
  expect(log()).toBe("");
  await trigger("A").click();
  await expect.poll(opened).toBe("A");
  await trigger("C").click();
  await settle();
  expect([opened(), log()]).toEqual(["A", "[A][C]"]);
});

test("ブラウザが直接開いた項目を受け取らなければ、元の項目に戻す", async () => {
  mount(Controlled);
  await expect.element(trigger("A")).toBeVisible();
  details("C").open = true;
  await settle();
  expect([opened(), log()]).toEqual(["A", "[C]"]);
  details("B").open = true;
  await settle();
  expect([opened(), log()]).toEqual(["B", "[C][B]"]);
});

test("閉じた項目へリンクで移動すると、その項目だけが開き、値も変わる", async () => {
  mount(Controlled);
  await expect.element(trigger("A")).toBeVisible();
  onTestFinished(() => history.replaceState(null, "", location.pathname + location.search));
  location.hash = "inside-B";
  await expect.poll(opened).toBe("B");
  await settle();
  expect(opened()).toBe("B");
  expect(log()).toMatch(/\[B\]$/);
});

test("入れ子の項目を開閉しても、外側は変わらない", async () => {
  mount(Nested);
  await trigger("X").click();
  await expect.poll(opened).toBe("AX");
  await trigger("Y").click();
  await expect.poll(opened).toBe("AY");
  await trigger("B").click();
  await settle();
  expect(opened()).toBe("YB");
});
