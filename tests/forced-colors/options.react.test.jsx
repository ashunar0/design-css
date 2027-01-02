// 候補の一覧のハイコントラスト表示。forced-color-adjust: none の中では、システムの色を自分で指定しないと、
// テーマの色が残って見えなくなる。OS の配色とテーマが食い違う組み合わせも見る。CSS は共通なので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/combobox.css";
import "@design-css/styles/command.css";
import "@design-css/styles/menu.css";
import "@design-css/styles/select.css";
import "@design-css/styles/steps.css";
import { mount } from "#lib";
import { Combobox } from "#ui/combobox";
import { Command } from "#ui/command";
import { Menu } from "#ui/menu";
import { Select } from "#ui/select";
import { Steps } from "#ui/steps";
import { useState } from "react";
import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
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
  無効でカーソルあり: { "data-disabled": "", "data-highlighted": "" },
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
    const expected = {
      カーソルなし: CanvasText,
      カーソルあり: HighlightText,
      無効: GrayText,
      無効でカーソルあり: HighlightText,
    };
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
    const colors = (selector) => {
      const { color, backgroundColor, borderTopColor } = getComputedStyle(
        root.querySelector(selector),
      );
      return { color, backgroundColor, borderTopColor };
    };
    await expect
      .poll(() => colors("a[data-highlighted]"))
      .toMatchObject({ color: HighlightText, backgroundColor: Highlight });
    expect(colors('[data-current] [data-part="indicator"]')).toEqual({
      color: HighlightText,
      backgroundColor: Highlight,
      borderTopColor: Highlight,
    });
  },
);

const branches = [
  { label: "東京", value: "tokyo" },
  { label: "大阪", value: "osaka", disabled: true },
];

const look = (item) => {
  const { color, backgroundColor } = getComputedStyle(item);
  const { disabled, highlighted } = item.dataset;
  return {
    disabled: disabled !== undefined,
    highlighted: highlighted !== undefined,
    color,
    backgroundColor,
  };
};

test.each([
  ["Select", "light", "light", Select],
  ["Select", "light", "dark", Select],
  ["Combobox", "light", "light", Combobox],
  ["Combobox", "light", "dark", Combobox],
])(
  "%s を開いたとき、選択中の無効な項目の文字と印が読める（テーマ %s、OS %s）",
  async (_name, theme, system, Component) => {
    await highContrast(theme, system);
    const root = mount(() => (
      <div>
        <Samples />
        <Component aria-label="拠点" items={branches} defaultValue="osaka" />
      </div>
    ));
    await page.getByRole("combobox").click();
    const item = page.getByRole("option", { name: "大阪" });
    await expect.element(item).toBeVisible();
    const { Highlight, HighlightText } = systemColors(root);
    await expect
      .poll(() => look(item.element()))
      .toEqual({
        disabled: true,
        highlighted: true,
        color: HighlightText,
        backgroundColor: Highlight,
      });
    const mark = item.element().querySelector('[data-part="item-indicator"]');
    expect(getComputedStyle(mark, "::before").backgroundColor).toBe(HighlightText);
  },
);

/** 実行すると、その項目が無効になる */
function Once({ tone }) {
  const [done, setDone] = useState(false);
  return (
    <Menu.Root closeOnSelect={false}>
      <Menu.Trigger>操作</Menu.Trigger>
      <Menu.Content>
        <Menu.Item value="delete" tone={tone} disabled={done} onSelect={() => setDone(true)}>
          <Menu.ItemText>削除</Menu.ItemText>
        </Menu.Item>
        <Menu.Item value="edit">
          <Menu.ItemText>編集</Menu.ItemText>
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}

test.each([undefined, "danger"])(
  "Menu で実行した項目が無効になっても読める。カーソルを外すと、無効な項目の色になる（tone %s）",
  async (tone) => {
    await highContrast("light", "dark");
    const root = mount(() => (
      <div>
        <Samples />
        <Once tone={tone} />
      </div>
    ));
    await page.getByRole("button", { name: "操作" }).click();
    await userEvent.keyboard("{ArrowDown}");
    const item = page.getByRole("menuitem", { name: "削除" });
    await expect.element(item).toHaveAttribute("data-highlighted");
    await userEvent.keyboard("{Enter}");
    await expect.element(item).toHaveAttribute("data-disabled");
    const { Highlight, HighlightText, GrayText } = systemColors(root);
    expect(look(item.element())).toEqual({
      disabled: true,
      highlighted: true,
      color: HighlightText,
      backgroundColor: Highlight,
    });
    await userEvent.keyboard("{ArrowDown}");
    await expect
      .poll(() => look(item.element()))
      .toMatchObject({
        disabled: true,
        highlighted: false,
        color: GrayText,
      });
  },
);
