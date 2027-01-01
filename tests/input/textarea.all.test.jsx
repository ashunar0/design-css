// サーバーの HTML の Textarea と、そこから動き始めたあとの操作
import "@design-css/styles/field.css";
import "@design-css/styles/textarea.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { commands, page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { TextareaForm, texts } from "./scenes";

const html = (name) => commands.serverHtml("tests/input/scenes.jsx", name);
const area = (name) => page.getByLabelText(name, { exact: true });
const values = () => [...document.querySelectorAll("textarea")].map((element) => element.value);

test("JavaScript が動く前から、値が変わらずに表示される", async () => {
  const root = document.body.appendChild(document.createElement("div"));
  root.innerHTML = await html("Texts");
  const expected = Object.values(texts).flatMap((text) => [text, text, text]);
  expect(values()).toEqual([...expected, ""]);
  root.remove();
});

test.each(["サーバーの HTML から動き始めた", "ブラウザで描いた"])(
  "%s欄で、入力、値の変更、リセットができる",
  async (from) => {
    mount(TextareaForm, from.startsWith("サーバー") ? await html("TextareaForm") : undefined);
    await expect.poll(values).toEqual(["最初", "最初", "使う側"]);
    for (const name of ["任せる", "Field で任せる", "使う側が持つ"]) {
      await area(name).click();
      await userEvent.keyboard("{End}a");
    }
    await expect.poll(values).toEqual(["最初a", "最初a", "使う側a"]);
    await page.getByRole("button", { name: "置き換え" }).click();
    await expect.poll(values).toEqual(["最初a", "最初a", "置き換え"]);
    await page.getByRole("button", { name: "送信" }).click();
    await expect.poll(sent).toBe("own=最初a&field=最初a&text=置き換え");
    // 送信の結果で描き直しても、入力した文字が残る
    expect(values()).toEqual(["最初a", "最初a", "置き換え"]);
    await page.getByRole("button", { name: "リセット" }).click();
    await expect.poll(values).toEqual(["最初", "最初", "使う側"]);
  },
);
