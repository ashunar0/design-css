// Table の並べ替えと、列の固定
// 色はデザインの CSS で決まる
import "../../designs/hisui.css";
import "@design-css/styles/table.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, server, userEvent } from "vitest/browser";
import { measured, nextFrame, pins, root, twoColumns } from "./helpers";
import { Sortable, Wide } from "./scenes";

test("見出しで Enter を押すと並べ替え、向きを aria-sort で伝え、フォーカスが残る", async () => {
  mount(Sortable);
  // Hono 版は、表示した直後に消すと、消したあとに計測が動いてエラーになる
  await nextFrame();
  const state = () => [
    [...document.querySelectorAll("tbody th")].map((e) => e.textContent.at(-1)).join(""),
    ...[...document.querySelectorAll("thead th")].slice(1).map((e) => e.getAttribute("aria-sort")),
  ];
  await expect.poll(state).toEqual(["213", null, "ascending"]);
  const due = page.getByRole("button", { name: "期限" });
  due.element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(state).toEqual(["312", null, "descending"]);
  await expect.element(due).toHaveFocus();

  // c7de97f: Enter を押し続けると、押している間ずっと並べ替えていた。1 回だけ並べ替える
  page.getByRole("button", { name: "番号" }).element().focus();
  await userEvent.keyboard("{Enter>6/}");
  await expect.poll(state).toEqual(["123", "ascending", null]);
});

test("固定した列は、横にスクロールしても動かず、端に線を引く", async () => {
  mount(Wide);
  await measured();
  const line = () => getComputedStyle(root().querySelector("tbody th"), "::after").borderRightStyle;
  expect(pins()).toEqual(twoColumns());
  expect(line()).toBe("none");

  root().scrollTo(100, 0);
  await expect.poll(line).toBe("solid");
  expect(root().scrollLeft).toBe(100);
  expect(pins()).toEqual(twoColumns());
});

test("フォーカスした要素が、固定した列の下に隠れない", async () => {
  mount(Wide);
  await measured();
  root().scrollTo(10_000, 0);
  page.getByRole("button", { name: "INV-3 を編集" }).element().focus();
  // Safari は、Option を押さないと、Tab でボタンに移らない
  const [down, up] = server.browser === "webkit" ? ["{Alt>}", "{/Alt}"] : ["", ""];
  await userEvent.keyboard(`{Shift>}${down}{Tab}${up}{/Shift}`);
  const button = page.getByRole("button", { name: "INV-3 の取引先を表示" });
  await expect.element(button).toHaveFocus();
  const edge = root().querySelector("tbody th").getBoundingClientRect().right;
  await expect.poll(() => button.element().getBoundingClientRect().left).toBeGreaterThan(edge);

  // 固定した列の中に移ったときは、表を動かさない
  root().scrollTo(100, 0);
  page.getByRole("checkbox", { name: "INV-1 を選択" }).element().focus();
  await nextFrame();
  expect(root().scrollLeft).toBe(100);
});
