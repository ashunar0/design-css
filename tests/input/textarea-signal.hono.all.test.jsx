// Hono 版だけの確認。Textarea の値を signal で渡す場合と、ブラウザが持つ最初の値（リセットで戻る値）
import "@design-css/styles/field.css";
import "@design-css/styles/textarea.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { Signals, shown } from "./textarea-signal";

const areas = () => [...document.querySelectorAll("textarea")];
const values = () => areas().map((element) => element.value);
const press = (name) => page.getByRole("button", { name }).click();

test.each(["サーバーの HTML から動き始めた", "ブラウザで描いた"])(
  "%s欄で、値を変えて描き直しても文字が二重にならず、リセットで今の値に戻る",
  async (from) => {
    const html = from.startsWith("サーバー")
      ? await commands.serverHtml("tests/input/textarea-signal.jsx", "Signals")
      : undefined;
    mount(Signals, html);
    await expect.poll(values).toEqual([shown, shown, shown, shown, shown, ""]);
    expect(areas().map((element) => element.defaultValue)).toEqual(values());

    await press("置き換え");
    const replaced = [...Array(4).fill("置き換え"), shown, ""];
    await expect.poll(values).toEqual(replaced);
    await press("描き直す");
    await expect.poll(() => document.querySelector("form").dataset.count).toBe("1");
    expect(areas().map((element) => element.defaultValue)).toEqual(replaced);

    for (const element of areas()) {
      element.focus();
      element.setSelectionRange(element.value.length, element.value.length);
      await userEvent.keyboard("a");
    }
    // 変更を受け取らない欄（2 つ目と 4 つ目）には、同じ値を使う欄に入力した文字も表示される
    const [own, both] = ["置き換えa", "置き換えaa"];
    await expect.poll(values).toEqual([own, both, own, both, `${shown}a`, "a"]);
    await press("リセット");
    await expect.poll(values).toEqual([own, own, own, own, shown, ""]);
  },
);
