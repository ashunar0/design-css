// Drawer の CSS の細かい条件。CSS は共通なので、React 版だけで確認する
import "@design-css/styles/button.css";
import "@design-css/styles/drawer.css";
import "@design-css/styles/sidebar.css";
import { mount } from "#lib";
import { Drawer } from "#ui/drawer";
import { expect, onTestFinished, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { emulateMedia } from "../lib/device.js";
import { Contents, Long, Placements } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const drawer = () => document.querySelector("dialog[open]");
const part = (name) => drawer().querySelector(`[data-scope="drawer"][data-part="${name}"]`);
const rect = (element) => element.getBoundingClientRect();
const settled = () => expect.poll(() => drawer()?.getAnimations()).toEqual([]);

test("端から滑り込み、動きを減らす設定では動かない", async () => {
  const starts = [];
  const record = ({ target, propertyName, pseudoElement }) => {
    if (propertyName !== "transform" || pseudoElement || !target.open) return;
    const animation = target.getAnimations().find((a) => a.transitionProperty === "transform");
    starts.push(animation.effect.getKeyframes()[0].transform);
  };
  document.addEventListener("transitionrun", record);
  onTestFinished(() => document.removeEventListener("transitionrun", record));
  mount(Placements);
  const open = async (name) => {
    await button(name).click();
    await expect.poll(drawer).not.toBeNull();
    await settled();
  };
  for (const name of ["標準", "左", "下"]) {
    await open(name);
    drawer().close();
    await expect.poll(drawer).toBeNull();
  }
  expect(starts).toEqual(["translateX(100%)", "translateX(-100%)", "translateY(100%)"]);

  await emulateMedia({ "prefers-reduced-motion": "reduce" });
  await open("下");
  expect(starts).toHaveLength(3);
  expect(rect(drawer()).bottom).toBe(innerHeight);
});

test("iPhone のノッチやホームバーの分だけ、画面の端に接する辺の余白を足す", async () => {
  const setInsets = (insets) => cdp().send("Emulation.setSafeAreaInsetsOverride", { insets });
  onTestFinished(() => setInsets({}));
  mount(Placements);
  const paddings = async (name) => {
    button(name).element().click();
    await settled();
    const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(drawer());
    drawer().close();
    return [paddingTop, paddingRight, paddingBottom, paddingLeft].map(Number.parseFloat);
  };
  await setInsets({ top: 40, right: 30, bottom: 20, left: 10 });
  expect(await paddings("標準")).toEqual([64, 54, 44, 24]);
  expect(await paddings("左")).toEqual([64, 24, 44, 34]);
  expect(await paddings("下")).toEqual([24, 54, 44, 34]);
});

// 見出しと Footer を残したままだと、本文がほとんど見えない
test("高さが足りない画面では、Body があっても全体がスクロールする", async () => {
  onTestFinished(() => page.viewport(1280, 900));
  await page.viewport(844, 390);
  mount(Long);
  for (const name of ["Body あり", "下の Body あり"]) {
    button(name).element().click();
    await settled();
    expect(drawer().scrollHeight).toBeGreaterThan(1000);
    drawer().scrollTo(0, 1e5);
    expect(rect(part("footer")).bottom).toBeLessThan(innerHeight);
    drawer().close();
  }
});

test("中の Sidebar は、文字の左端が見出しとそろい、余白が二重にならない", async () => {
  mount(Contents);
  button("目次を開く").element().click();
  await settled();
  const link = drawer().querySelector("a");
  const textLeft = rect(link).left + Number.parseFloat(getComputedStyle(link).paddingLeft);
  expect(textLeft).toBe(rect(part("title")).left);
  expect(rect(link).top - rect(part("title")).bottom).toBe(16);
});

test("見出しや Footer がなければ、Body を端まで広げ、× と重ねない", async () => {
  mount(() => (
    <main>
      {[false, true].map((hasClose) => (
        <Drawer.Root key={String(hasClose)}>
          <Drawer.Trigger>{hasClose ? "× だけ" : "本文だけ"}</Drawer.Trigger>
          <Drawer.Content aria-label="説明">
            {hasClose && <Drawer.CloseButton />}
            <Drawer.Body>
              <p style={{ margin: 0 }}>本文</p>
            </Drawer.Body>
            {/* 閉じた Drawer は場所を取らないので、末尾に置いても、下の端まで広げる */}
            <Drawer.Root>
              <Drawer.Content aria-label="中" />
            </Drawer.Root>
          </Drawer.Content>
        </Drawer.Root>
      ))}
    </main>
  ));
  button("本文だけ").element().click();
  await settled();
  expect([rect(part("body")).top, rect(part("body")).bottom]).toEqual([0, innerHeight]);
  expect(rect(part("body").firstElementChild).top).toBe(24);
  drawer().close();
  button("× だけ").element().click();
  await settled();
  expect(rect(part("body")).top).toBeGreaterThanOrEqual(rect(part("close-button")).bottom);
  expect(rect(part("body")).bottom).toBe(innerHeight);
});
