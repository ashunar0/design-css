// 下線だけの入力欄の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/field.css";
import "@design-css/styles/input.css";
import "@design-css/styles/password-input.css";
import { mount } from "#lib";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { Lines } from "./scenes";

const names = ["Input", "Input（アイコン）", "Field.Input", "PasswordInput"];
const field = (name) => page.getByLabelText(name, { exact: true }).element();
/** 線を引く要素。PasswordInput は、ボタンも囲む枠 */
const box = (name) =>
  field(name).closest('[data-scope="password-input"][data-part="control"]') ?? field(name);

/** 見分けられる状態の違い */
const look = (name) => {
  const style = getComputedStyle(box(name));
  return {
    sides: [style.borderTopWidth, style.borderLeftWidth, style.borderRightWidth].join(" "),
    line: `${style.borderBottomWidth} ${style.borderBottomStyle}`,
    color: style.borderBottomColor,
    background: style.backgroundColor,
    radius: style.borderTopLeftRadius,
  };
};
/** 変数の色を、ブラウザが計算した値にする */
const color = (name) => {
  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.color = `var(${name})`;
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
};
const states = {
  標準: {},
  無効: { disabled: true },
  読み取り専用: { readOnly: true },
  エラー: { invalid: true },
};

test.each(["light", "dark"])("線は下だけで、どの状態も見分けられる（%s）", async (theme) => {
  document.documentElement.dataset.theme = theme;
  onTestFinished(() => delete document.documentElement.dataset.theme);
  mount(() => (
    <div style={{ "--ui-duration-fast": "0s", "--ui-input-disabled-bg": "rgb(1, 2, 3)" }}>
      <Lines states={states} />
    </div>
  ));
  await expect.element(page.getByLabelText("PasswordInput エラー")).toBeVisible();
  const clear = "rgba(0, 0, 0, 0)";
  const base = { sides: "0px 0px 0px", radius: "0px", background: clear };
  const [border, invalid, ring] = [
    "--ui-input-border",
    "--ui-color-invalid",
    "--ui-color-ring",
  ].map(color);
  for (const name of names) {
    expect(look(`${name} 標準`)).toEqual({ ...base, line: "1px solid", color: border });
    expect(look(`${name} 無効`)).toMatchObject({ line: "1px solid", background: "rgb(1, 2, 3)" });
    expect(look(`${name} 読み取り専用`)).toEqual({ ...base, line: "1px dashed", color: border });
    expect(look(`${name} エラー`)).toEqual({ ...base, line: "1px solid", color: invalid });
    field(`${name} 標準`).focus();
    expect(look(`${name} 標準`)).toEqual({ ...base, line: "2px solid", color: ring });
    field(`${name} 読み取り専用`).focus();
    expect(look(`${name} 読み取り専用`)).toEqual({ ...base, line: "2px dashed", color: ring });
    field(`${name} エラー`).focus();
    expect(look(`${name} エラー`)).toEqual({ ...base, line: "2px solid", color: invalid });
  }
});

test("フォーカスしても、高さと文字の位置が変わらない", async () => {
  mount(() => <Lines />);
  await expect.element(page.getByLabelText("PasswordInput 標準")).toBeVisible();
  /** 枠線と余白を除いた範囲。文字はこの中央に表示される */
  const position = (name) => {
    const { top, height } = box(name).getBoundingClientRect();
    const { borderTopWidth, borderBottomWidth, paddingTop, paddingBottom } = getComputedStyle(
      box(name),
    );
    const [start, bottom, before, after] = [
      borderTopWidth,
      borderBottomWidth,
      paddingTop,
      paddingBottom,
    ].map(Number.parseFloat);
    return [top, height, (start + before + height - bottom - after) / 2];
  };
  for (const name of names.map((name) => `${name} 標準`)) {
    field(name).blur();
    const before = position(name);
    field(name).focus();
    expect(position(name)).toEqual(before);
  }
});

test("デザインの CSS で、フォーカス中の線の色だけを変えられる。エラーの色は残る", async () => {
  const style = document.head.appendChild(document.createElement("style"));
  onTestFinished(() => style.remove());
  // docs/guide.md に書いた上書きの例
  style.textContent = `@layer ui.design {
    [data-flushed]:is(:focus-visible, :has(> [data-part="input"]:focus-visible)):not([aria-invalid="true"], [data-invalid]) {
      border-color: var(--ui-color-fg-soft);
    }
  }`;
  mount(() => (
    <div style={{ "--ui-duration-fast": "0s" }}>
      <Lines states={states} />
    </div>
  ));
  await expect.element(page.getByLabelText("PasswordInput エラー")).toBeVisible();
  const [soft, invalid, border] = [
    "--ui-color-fg-soft",
    "--ui-color-invalid",
    "--ui-input-border",
  ].map(color);
  for (const name of names) {
    field(`${name} 標準`).focus();
    expect(look(`${name} 標準`)).toMatchObject({ line: "2px solid", color: soft });
    field(`${name} エラー`).focus();
    expect(look(`${name} エラー`)).toMatchObject({ line: "2px solid", color: invalid });
    expect(look(`${name} 標準`).color).toBe(border);
  }
});
