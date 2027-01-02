// サーバーの HTML から動き始める場合。React は要素をそのまま使うので、動く前の開閉を引き継ぐ
import "@design-css/styles/accordion.css";
import "@design-css/styles/collapsible.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { commands, page } from "vitest/browser";
import { Multiple, Single } from "./scenes";
import { Basic } from "../collapsible/scenes";

const opened = () =>
  [...document.querySelectorAll("details")]
    .filter((e) => e.open)
    .map((e) => e.querySelector("summary").textContent.at(-1))
    .join("");
const settle = () => new Promise((resolve) => setTimeout(resolve, 300));
/** サーバーの HTML を、JavaScript が動く前に押した状態 */
const pressed = async (file, name, early) => {
  const held = document.body.appendChild(document.createElement("div"));
  held.innerHTML = await commands.serverHtml(file, name);
  for (const summary of held.querySelectorAll("summary"))
    if (early.includes(summary.textContent.at(-1))) summary.click();
  const html = held.innerHTML;
  held.remove();
  return html;
};

test.each([
  ["1 つだけ開く Accordion", "accordion", "Single", Single, "B", "B"],
  ["複数開く Accordion", "accordion", "Multiple", Multiple, "BC", "ABC"],
  ["Collapsible", "collapsible", "Basic", Basic, "件", "件"],
])("%s", async (_, folder, name, Scene, early, expected) => {
  const html = await pressed(`tests/${folder}/scenes.jsx`, name, early);
  expect(html).toMatch(/<details[^>]* open/);
  mount(Scene, html);
  await settle();
  expect(opened()).toBe(expected);
  // 続けて開閉できる
  const last = early.at(-1);
  const summary = [...document.querySelectorAll("summary")].find((e) =>
    e.textContent.endsWith(last),
  );
  const before = summary.parentElement.open;
  await page.elementLocator(summary).click();
  await settle();
  expect(summary.parentElement.open).toBe(!before);
});
