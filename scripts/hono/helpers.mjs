// 見本の画面を操作するときの、共通の処理
import { settle } from "../lib/check.mjs";

export const button = (page, name) => page.getByRole("button", { name, exact: true });
/** 開いている Dialog */
export const open = (page) => page.locator("dialog[open]");
export const isFocused = (locator) => locator.evaluate((e) => document.activeElement === e);
/** フォーカスのある要素の名前 */
export const focused = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    return element === document.body
      ? "body"
      : (element.getAttribute("aria-label") ?? element.textContent.trim());
  });
/** 押し続ける。離すまでの間に、キーリピートの keydown が続けて届く */
export const hold = async (page, times = 6) => {
  for (let count = 0; count < times; count++) {
    await page.keyboard.down("Enter");
    await page.waitForTimeout(40);
  }
  await page.keyboard.up("Enter");
  await settle(page);
};
/** { server: true } で開いた画面を、ブラウザで描き直す */
export const start = async (page) => {
  await page.waitForFunction(() => window.start);
  await page.evaluate(() => window.start());
  await settle(page);
};

/** 欄のフォーカス、入力、開閉、Zag.js が外側への移動を検知した時刻を記録する。戻り値の関数で読む */
export const recordEvents = async (page) => {
  await page.evaluate(() => {
    const events = (window.events = []);
    const nameOf = (e) => e.getAttribute?.("aria-label") ?? e.id ?? e.nodeName;
    const add = (text) => events.push(`${Math.round(performance.now())} ${text}`);
    for (const type of ["focusin", "focusout", "keydown", "input"])
      document.addEventListener(
        type,
        (e) =>
          add(
            `${type}: ${nameOf(e.target)}${type === "input" ? ` = ${e.target.value}` : (e.key ?? "")}`,
          ),
        true,
      );
    // Zag.js は、一覧の外への移動を、focus.outside と pointerdown.outside で知らせる
    const dispatch = EventTarget.prototype.dispatchEvent;
    EventTarget.prototype.dispatchEvent = function (event) {
      if (event.type.endsWith(".outside")) add(`${event.type}: ${nameOf(this)}`);
      return dispatch.call(this, event);
    };
    new MutationObserver((changes) => {
      for (const { target } of changes)
        add(`aria-expanded: ${nameOf(target)} = ${target.getAttribute("aria-expanded")}`);
    }).observe(document, { subtree: true, attributeFilter: ["aria-expanded"] });
  });
  return () => page.evaluate(() => window.events);
};
