// 候補の一覧のハイコントラスト表示。forced-color-adjust: none の中では、システムの色を自分で指定しないと、
// テーマの色が残って見えなくなる。OS の配色とテーマが食い違う組み合わせも見る。CSS は共通なので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/combobox.css";
import "@design-css/styles/command.css";
import "@design-css/styles/menu.css";
import "@design-css/styles/select.css";
import "@design-css/styles/steps.css";
import { mount } from "#lib";
import { Command } from "#ui/command";
import { Steps } from "#ui/steps";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { emulateMedia } from "../lib/device.js";

const combinations = ["light", "dark"].flatMap((theme) =>
  ["light", "dark"].map((system) => [theme, system]),
);

async function highContrast(theme, system) {
  document.documentElement.dataset.theme = theme;
  onTestFinished(() => delete document.documentElement.dataset.theme);
  await emulateMedia({ "forced-colors": "active", "prefers-color-scheme": system });
}

/** システムの色の、いまの値 */
function systemColors(root) {
  const color = (name) => getComputedStyle(root.querySelector(`[data-color="${name}"]`)).color;
  return Object.fromEntries(names.map((name) => [name, color(name)]));
}
const names = ["Canvas", "CanvasText", "Highlight", "HighlightText", "GrayText"];
const Samples = () =>
  names.map((name) => (
    <i key={name} data-color={name} style={{ color: name, forcedColorAdjust: "none" }} />
  ));

const states = {
  カーソルなし: {},
  カーソルあり: { "data-highlighted": "" },
  無効: { "data-disabled": "" },
};

test.each(combinations)(
  "選択中の印と矢印は、項目の文字と同じ色になる（テーマ %s、OS %s）",
  async (theme, system) => {
    await highContrast(theme, system);
    const root = mount(() => (
      <div>
        <Samples />
        {Object.entries(states).map(([state, attributes]) => (
          <section key={state} data-state={state} style={{ color: "var(--ui-color-fg-soft)" }}>
            {["select", "combobox", "menu"].map((scope) => (
              <div key={scope} data-scope={scope} data-part="item" {...attributes}>
                {scope}
                <span data-scope={scope} data-part="item-indicator" />
              </div>
            ))}
            <div data-scope="menu" data-part="trigger-item" {...attributes}>
              入れ子
            </div>
          </section>
        ))}
      </div>
    ));
    const { CanvasText, HighlightText, GrayText } = systemColors(root);
    const expected = { カーソルなし: CanvasText, カーソルあり: HighlightText, 無効: GrayText };
    for (const [state, color] of Object.entries(expected)) {
      const find = (selector) => root.querySelector(`[data-state="${state}"] ${selector}`);
      const items = ["select", "combobox", "menu"].map(
        (e) => `[data-scope="${e}"][data-part="item"]`,
      );
      const arrow = '[data-part="trigger-item"]';
      for (const item of [...items, arrow])
        expect([state, item, getComputedStyle(find(item)).color]).toEqual([state, item, color]);
      const marks = [
        ...items.map((item) => [`${item} > [data-part="item-indicator"]`, "::before"]),
        [arrow, "::after"],
      ];
      for (const [selector, pseudo] of marks) {
        const { backgroundColor } = getComputedStyle(find(selector), pseudo);
        expect([state, selector, backgroundColor]).toEqual([state, selector, color]);
      }
    }
  },
);

test.each(combinations)(
  "Command のリンクにした項目の文字と、Steps の今の段階が読める（テーマ %s、OS %s）",
  async (theme, system) => {
    await highContrast(theme, system);
    const root = mount(() => (
      <div>
        <Samples />
        <Command.Root>
          <Command.Input aria-label="移動先" />
          <Command.List>
            <Command.Item value="申請" asChild>
              <a href="#apply">申請</a>
            </Command.Item>
          </Command.List>
        </Command.Root>
        <Steps steps={["選択", "確認"]} defaultStep={0} />
      </div>
    ));
    await expect.element(page.getByRole("option", { name: "申請" })).toBeVisible();
    const { Highlight, HighlightText } = systemColors(root);
    const look = (selector) => {
      const { color, backgroundColor, borderTopColor } = getComputedStyle(
        root.querySelector(selector),
      );
      return { color, backgroundColor, borderTopColor };
    };
    await expect
      .poll(() => look("a[data-highlighted]"))
      .toMatchObject({ color: HighlightText, backgroundColor: Highlight });
    expect(look('[data-current] [data-part="indicator"]')).toEqual({
      color: HighlightText,
      backgroundColor: Highlight,
      borderTopColor: Highlight,
    });
  },
);
