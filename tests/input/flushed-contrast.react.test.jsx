// ハイコントラスト表示の、下線だけの入力欄。CSS は共通なので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/field.css";
import "@design-css/styles/input.css";
import "@design-css/styles/password-input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { emulateMedia } from "../lib/device";
import { Lines } from "./scenes";

test("ハイコントラスト表示でも、下線が見え、状態を見分けられる", async () => {
  await emulateMedia({ "forced-colors": "active" });
  mount(() => (
    <div>
      <i style={{ color: "GrayText", backgroundColor: "Canvas" }} />
      <Lines
        states={{
          標準: {},
          無効: { disabled: true },
          読み取り専用: { readOnly: true },
          エラー: { invalid: true },
        }}
      />
    </div>
  ));
  await expect.element(page.getByLabelText("PasswordInput エラー")).toBeVisible();
  const { color: gray, backgroundColor: canvas } = getComputedStyle(document.querySelector("i"));
  const look = (name) => {
    const field = page.getByLabelText(name, { exact: true }).element();
    const box = field.closest('[data-scope="password-input"][data-part="control"]') ?? field;
    const style = getComputedStyle(box);
    expect(style.borderBottomColor).not.toBe(canvas);
    expect([style.borderTopWidth, style.borderLeftWidth]).toEqual(["0px", "0px"]);
    return [
      style.borderBottomWidth,
      style.borderBottomStyle,
      style.borderBottomColor === gray,
      style.outlineStyle,
    ];
  };
  for (const name of ["Input", "Input（アイコン）", "Field.Input", "PasswordInput"]) {
    document.activeElement.blur();
    expect(look(`${name} 標準`)).toEqual(["1px", "solid", false, "none"]);
    expect(look(`${name} 無効`)).toEqual(["1px", "solid", true, "none"]);
    expect(look(`${name} 読み取り専用`)).toEqual(["1px", "dashed", false, "none"]);
    expect(look(`${name} エラー`)).toEqual(["2px", "solid", false, "none"]);
    // フォーカスは、ほかの入力欄と同じ輪でも示す。エラーの太い線と見分けるため
    for (const [state, width] of [
      ["標準", "2px"],
      ["エラー", "2px"],
    ]) {
      page.getByLabelText(`${name} ${state}`, { exact: true }).element().focus();
      expect(look(`${name} ${state}`)).toEqual([width, "solid", false, "solid"]);
    }
  }
});
