// Slider の操作、読み上げ、送信
import "../../designs/hisui.css";
import "@design-css/styles/slider.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { Controlled, InForm, Refused, States } from "./scenes";

const slider = (name) => page.getByRole("slider", { name, exact: true });
const text = (id) => document.querySelector(`[data-testid="${id}"]`).textContent;

test("キーボードで動かす。つまみは追い越さず、そのたびに動かし終わったことを伝える", async () => {
  mount(() => <Controlled initial={[78, 80]} />);
  const low = slider("範囲 下限");
  await expect.element(low).toHaveValue("78");
  low.element().focus();
  await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
  await expect.poll(() => text("value")).toBe("80-80");
  await expect.element(low).toHaveValue("80");
  expect(text("ends")).toBe("79-80 80-80");
  slider("範囲 上限").element().focus();
  await userEvent.keyboard("{Home}");
  await expect.poll(() => text("value")).toBe("80-80");
  await userEvent.keyboard("{End}");
  await expect.poll(() => text("value")).toBe("80-100");
});

test("押した位置に近いほうのつまみが動く。終わりは、離したときに 1 回だけ伝える", async () => {
  mount(Controlled);
  await expect.element(slider("範囲 下限")).toBeInTheDocument();
  const control = document.querySelector('[data-part="control"]');
  const { width, height } = control.getBoundingClientRect();
  // つまみの中心は、端から 8px 内側を動く
  const at = (percent) => ({ x: 8 + ((width - 16) * percent) / 100, y: height / 2 });
  await userEvent.click(control, { position: at(70), force: true });
  await expect.poll(() => text("value")).toBe("20-70");
  await userEvent.click(control, { position: at(30), force: true });
  await expect.poll(() => text("value")).toBe("30-70");
  await expect.poll(() => text("ends")).toBe("20-70 30-70");
});

test("使う側が値を変えなければ、表示も元に戻す", async () => {
  mount(Refused);
  const input = slider("音量");
  await expect.element(input).toHaveValue("50");
  input.element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(input).toHaveValue("50");
});

test("名前と値を読み上げる。読み取り専用は動かず、無効は操作できない", async () => {
  mount(States);
  // 円記号の全角と半角は、ブラウザによって違う
  await expect
    .poll(() => slider("価格帯 下限").element().getAttribute("aria-valuetext"))
    .toMatch(/^[¥￥]200$/);
  await expect.element(slider("明るさ 上限")).toBeVisible();
  await expect.element(slider("無効")).toBeDisabled();
  await expect.element(slider("無効")).toHaveAttribute("aria-invalid", "true");
  const locked = slider("読み取り専用");
  await expect.element(locked).toHaveAttribute("aria-readonly", "true");
  locked.element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(locked).toHaveValue("40");
});

test("Field の名前と補足文が付く。同じ名前で 2 つ送信し、リセットで最初の値に戻す", async () => {
  mount(InForm);
  const low = slider("予算 下限");
  await expect.element(low).toHaveAccessibleDescription("補足");
  low.element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await page.getByRole("button", { name: "送信" }).click();
  await expect.poll(sent).toBe("budget=30&budget=80&volume=40");
  await page.getByRole("button", { name: "リセット" }).click();
  await expect.element(low).toHaveValue("20");
  await page.getByRole("button", { name: "送信" }).click();
  // WebKit では、リセットした <output> に前の文字が残る
  await expect.poll(sent).toMatch(/budget=20&budget=80&volume=40$/);
});
