// Select の基本の操作
import "@design-css/styles/select.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { choose, clickCorner, select, state } from "./actions";
import { Basic } from "./scenes";

test("マウスで開いて選択し、外側を押すと閉じる", async () => {
  mount(() => (
    <div style={{ padding: 100 }}>
      <Basic />
    </div>
  ));
  await choose("果物", "もも");
  await expect.poll(() => state("果物")).toEqual(["もも", false]);
  await expect.element(select("果物")).toHaveFocus();
  await select("果物").click();
  await expect.poll(() => state("果物")).toEqual(["もも", true]);
  await clickCorner();
  await expect.poll(() => state("果物")).toEqual(["もも", false]);
});

test("キーボードで開いて選択し、Esc で閉じる", async () => {
  mount(Basic);
  const highlighted = () => document.querySelector("[data-highlighted]")?.textContent;
  await expect.element(select("果物")).toBeVisible();
  select("果物").element().focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(highlighted).toBe("みかん");
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(highlighted).toBe("もも");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => state("果物")).toEqual(["もも", false]);
  await expect.element(select("果物")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(highlighted).toBe("もも");
  await userEvent.keyboard("{ArrowUp}{Escape}");
  await expect.poll(() => state("果物")).toEqual(["もも", false]);
  await expect.element(select("果物")).toHaveFocus();
});
