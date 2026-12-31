// Switch の CSS。React 版と Hono 版で同じなので、React 版だけで確認する
import "@design-css/styles/switch.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { Switch } from "#ui/switch";

test("右から左の表示では、オンのつまみが左へ動く", async () => {
  mount(() => (
    <div>
      <Switch defaultChecked>左から右</Switch>
      <div dir="rtl">
        <Switch defaultChecked>右から左</Switch>
      </div>
    </div>
  ));
  // つまみは疑似要素なので、位置の代わりに、動かす量を読む
  const move = (name) =>
    Number.parseFloat(
      getComputedStyle(page.getByRole("switch", { name }).element(), "::before").translate,
    );
  await expect.element(page.getByRole("switch", { name: "右から左" })).toBeVisible();
  await expect.poll(() => move("左から右")).toBeGreaterThan(0);
  await expect.poll(() => move("右から左")).toBe(-move("左から右"));
});
