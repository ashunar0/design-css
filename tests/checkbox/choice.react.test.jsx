// Checkbox・Switch・RadioGroup に共通の CSS（choice.css）。React 版と Hono 版で同じなので、React 版だけで確認する
import "@design-css/styles/checkbox.css";
import "@design-css/styles/radio-group.css";
import "@design-css/styles/switch.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { Checkbox } from "#ui/checkbox";
import { RadioGroup } from "#ui/radio-group";
import { Switch } from "#ui/switch";

test("ラベルが折り返しても、操作する要素は 1 行目の中央にそろう", async () => {
  const label = "幅が狭いときに折り返す、長いラベル";
  mount(() => (
    <div style={{ width: 160 }}>
      <Checkbox description="補足文">{label}</Checkbox>
      <Switch description="補足文">{label}</Switch>
      <RadioGroup aria-label="支払い" items={[{ value: "a", label, description: "補足文" }]} />
    </div>
  ));
  await expect.poll(() => document.querySelectorAll("input").length).toBe(3);
  for (const input of document.querySelectorAll("input")) {
    const range = document.createRange();
    range.selectNodeContents(
      input.parentElement.querySelector('[data-part="label"], [data-part="item-text"]'),
    );
    const lines = range.getClientRects();
    expect(lines.length).toBeGreaterThan(1);
    const center = ({ top, height }) => top + height / 2;
    const offset = center(input.getBoundingClientRect()) - center(lines[0]);
    expect(Math.abs(offset), input.dataset.scope).toBeLessThanOrEqual(1);
  }
});
