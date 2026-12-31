// ショートカット。React を使わない共通の関数なので、1 回だけ動かす
import { beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { onHotkey } from "../../packages/core/src/functions/hotkey";
import { compose, pressWhileComposing } from "../lib/composition.js";

let ran;
beforeEach(() => {
  ran = [];
  document.body.innerHTML = `
    <button>ボタン</button><input id="text"><textarea></textarea><select></select>
    <input type="checkbox"><div contenteditable>編集</div>`;
  focus("button");
});

const focus = (selector) => document.querySelector(selector).focus();
const listen = (...all) => {
  for (const keys of all) onTestFinished(onHotkey(keys, () => ran.push(keys)));
};
const setPlatform = (name) => {
  const spy = vi.spyOn(navigator, "platform", "get").mockReturnValue(name);
  onTestFinished(() => spy.mockRestore());
};
/** 押したキーごとに、実行されたものを返す */
const press = async (...all) => {
  const results = [];
  for (const keys of all) {
    await userEvent.keyboard(keys);
    results.push(ran.splice(0).join());
  }
  return results;
};

test("mod は Mac では ⌘、ほかでは Ctrl。余分な修飾キーがあれば実行しない", async () => {
  listen("mod+k", "mod+shift+k");
  const keys = [
    "{Meta>}k{/Meta}",
    "{Control>}k{/Control}",
    "{Meta>}{Control>}k{/Control}{/Meta}",
    "{Meta>}{Shift>}k{/Shift}{/Meta}",
    // Windows の AltGr は、Ctrl と Alt を同時に押したことになる
    "{Control>}{Alt>}k{/Alt}{/Control}",
  ];
  setPlatform("MacIntel");
  expect(await press(...keys)).toEqual(["mod+k", "", "", "mod+shift+k", ""]);
  setPlatform("Win32");
  expect(await press(...keys)).toEqual(["", "mod+k", "", "", ""]);
});

test("文字を入力する要素の中では、mod の付いたものだけを実行する", async () => {
  setPlatform("MacIntel");
  listen("mod+k", "/", "?");
  const results = {};
  for (const selector of ["#text", "textarea", "select", "[contenteditable]", "[type=checkbox]"]) {
    focus(selector);
    results[selector] = await press("/", "{Shift>}?{/Shift}", "{Meta>}k{/Meta}");
  }
  const typing = ["", "", "mod+k"];
  expect(results).toEqual({
    "#text": typing,
    textarea: typing,
    select: typing,
    "[contenteditable]": typing,
    "[type=checkbox]": ["/", "?", "mod+k"],
  });
  expect(document.querySelector("#text").value).toBe("/?");
});

test("押し続けても 1 回だけ実行し、ブラウザの動作は毎回止める", async () => {
  setPlatform("MacIntel");
  listen("mod+k");
  const prevented = [];
  const record = (event) =>
    event.key === "k" && prevented.push([event.repeat, event.defaultPrevented]);
  addEventListener("keydown", record);
  onTestFinished(() => removeEventListener("keydown", record));
  await userEvent.keyboard("{Meta>}{k>3/}{/Meta}");
  expect(prevented).toEqual([
    [false, true],
    [true, true],
    [true, true],
  ]);
  expect(ran).toEqual(["mod+k"]);
});

test("変換中は実行しない", async () => {
  setPlatform("MacIntel");
  listen("mod+k", "enter");
  focus("#text");
  await compose("け");
  await pressWhileComposing("Enter", () => {});
  const event = new KeyboardEvent("keydown", { key: "k", metaKey: true, isComposing: true });
  dispatchEvent(event);
  expect(ran).toEqual([]);
});

test("かな入力で key が「の」になっても、キーの位置で実行する", () => {
  setPlatform("MacIntel");
  listen("mod+k");
  dispatchEvent(new KeyboardEvent("keydown", { key: "の", code: "KeyK", metaKey: true }));
  expect(ran).toEqual(["mod+k"]);
});

test.each(["ctrl+k", "mod+", ""])("使えない書き方「%s」は例外にする", (keys) => {
  expect(() => onHotkey(keys, () => {})).toThrow("使えない");
});
