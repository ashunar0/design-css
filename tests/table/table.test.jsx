// Table の選択、スクロール、列の幅の計測
import "@design-css/styles/table.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { firstWidth, measured, pins, root, twoColumns } from "./helpers";
import { Changing, Limited, Sortable, Wide } from "./scenes";

test("選択した行に印が付き、並べ替えても変わらない", async () => {
  mount(Sortable);
  const selected = () =>
    [...document.querySelectorAll("[data-selected] th")].map((e) => e.textContent);
  await page.getByRole("checkbox", { name: "INV-3 を選択" }).click();
  await expect.poll(selected).toEqual(["INV-1", "INV-3"]);
  await page.getByRole("button", { name: "期限" }).click();
  await expect.poll(selected).toEqual(["INV-3", "INV-1"]);
  await page.getByRole("checkbox", { name: "INV-1 を選択" }).click();
  await expect.poll(selected).toEqual(["INV-3"]);
});

test("はみ出したときだけ、キーボードでスクロールできるように、フォーカスでき、名前が付く", async () => {
  mount(Wide);
  const group = page.getByRole("group", { name: "請求書" });
  await expect.element(group).toHaveAttribute("tabindex", "0");
  page.getByTestId("frame").element().style.width = "70rem";
  await expect.element(group).not.toBeInTheDocument();
  expect(root().hasAttribute("tabindex")).toBe(false);
});

test("列の幅が変わると位置を測り直し、固定した列が半分を超えると固定しない", async () => {
  mount(Changing);
  await measured();
  const before = firstWidth();
  for (const row of root().querySelectorAll("tbody tr")) row.cells[0].style.paddingRight = "42px";
  expect(firstWidth()).toBeGreaterThan(before);
  await expect.poll(pins).toEqual(twoColumns());

  await page.getByRole("button", { name: "3 列を固定" }).click();
  await expect.poll(() => pins().flat()).toEqual([]);
});

test("描き直しても、測った位置とスクロールの位置が変わらない", async () => {
  mount(Changing);
  await measured();
  root().scrollTo(100, 0);
  await expect.poll(() => root().hasAttribute("data-scrolled")).toBe(true);
  const styles = root().style.cssText;
  expect(styles).toContain("--ui-table-pin-2");
  await page.getByRole("button", { name: "描き直し 0" }).click();
  await expect.element(page.getByRole("button", { name: "描き直し 1" })).toBeVisible();
  expect([root().style.cssText, root().scrollLeft]).toEqual([styles, 100]);
  expect(pins()).toEqual(twoColumns());
});

// Hono は、style が別のオブジェクトになるたびに、計測した値も消す
test("途中で高さを制限し、そのあと描き直しても、測った位置が残る", async () => {
  mount(Changing);
  await measured();
  await page.getByRole("button", { name: "高さを制限" }).click();
  await expect.poll(() => root().style.maxHeight).toBe("8rem");
  await measured();
  const styles = root().style.cssText;
  await page.getByRole("button", { name: "描き直し 0" }).click();
  await expect.element(page.getByRole("button", { name: "描き直し 1" })).toBeVisible();
  expect(root().style.cssText).toBe(styles);
  expect(pins()).toEqual(twoColumns());
});

test("縦と横にスクロールすると、見出し、固定した列、ほかのセルの順に手前に表示する", async () => {
  mount(Limited);
  await measured();
  root().scrollTo(180, 60);
  const front = (cell) => {
    const { left, top } = cell.getBoundingClientRect();
    return cell.contains(document.elementFromPoint(left + 4, top + 20));
  };
  const [head, , second] = root().querySelectorAll("tr");
  await expect.poll(() => root().hasAttribute("data-scrolled")).toBe(true);
  expect(head.getBoundingClientRect().top - root().getBoundingClientRect().top).toBeLessThan(2);
  expect([...head.cells].slice(0, 2).map(front)).toEqual([true, true]);
  expect([...second.cells].slice(0, 2).map(front)).toEqual([true, true]);
});
