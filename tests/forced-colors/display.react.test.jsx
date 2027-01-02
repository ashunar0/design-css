// ハイコントラスト表示。背景の色で描いた印は、対応を忘れると見えなくなる。CSS は共通なので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/breadcrumbs.css";
import "@design-css/styles/progress.css";
import "@design-css/styles/segment-group.css";
import "@design-css/styles/pin-input.css";
import "@design-css/styles/slider.css";
import "@design-css/styles/steps.css";
import "@design-css/styles/timeline.css";
import "@design-css/styles/toggle.css";
import "@design-css/styles/toggle-group.css";
import { mount } from "#lib";
import { Breadcrumbs } from "#ui/breadcrumbs";
import { PinInput } from "#ui/pin-input";
import { Progress } from "#ui/progress";
import { SegmentGroup } from "#ui/segment-group";
import { Slider } from "#ui/slider";
import { Steps } from "#ui/steps";
import { Timeline } from "#ui/timeline";
import { Toggle } from "#ui/toggle";
import { ToggleGroup } from "#ui/toggle-group";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { emulateMedia } from "../lib/device.js";

test("ハイコントラスト表示でも、矢印・線・進んだ分・今の段階がわかる", async () => {
  await emulateMedia({ "forced-colors": "active" });
  const root = mount(() => (
    <div>
      <i style={{ color: "CanvasText", backgroundColor: "Highlight" }} />
      <Breadcrumbs>
        <Breadcrumbs.Item href="#">ホーム</Breadcrumbs.Item>
        <Breadcrumbs.Item current>経費申請</Breadcrumbs.Item>
      </Breadcrumbs>
      <Timeline>
        <Timeline.Item state="done">申請</Timeline.Item>
        <Timeline.Item>承認</Timeline.Item>
      </Timeline>
      <Progress label="送信中" value={40} />
      <Steps steps={["選択", "確認", "完了"]} defaultStep={1} />
    </div>
  ));
  await expect.element(page.getByRole("progressbar")).toBeVisible();
  const style = (selector, pseudo) => getComputedStyle(root.querySelector(selector), pseudo);
  const background = (...target) => style(...target).backgroundColor;
  const { color: text, backgroundColor: highlight } = style("i");
  expect(text).not.toBe(highlight);

  const step = (n) => `[data-scope="steps"] li:nth-child(${n}) [data-part="indicator"]`;
  expect({
    矢印: background('[data-scope="breadcrumb"] li:last-child', "::before"),
    段階の線: background('[data-scope="timeline"] li', "::after"),
    段階の印: background('[data-scope="timeline"] li [data-part="indicator"]', "::before"),
    進んだ分: background('[data-scope="progress"][data-part="range"]'),
    棒の枠: style('[role="progressbar"]').outlineStyle,
    完了した段階の印: background(step(1), "::before"),
    今の段階: background(step(2)),
  }).toEqual({
    矢印: text,
    段階の線: text,
    段階の印: text,
    進んだ分: highlight,
    棒の枠: "solid",
    完了した段階の印: text,
    今の段階: highlight,
  });
});

test("ハイコントラスト表示でも、選択中の項目とオンのボタンがわかる", async () => {
  await emulateMedia({ "forced-colors": "active" });
  const root = mount(() => (
    <div>
      <i style={{ backgroundColor: "Highlight" }} />
      <SegmentGroup
        label="表示"
        items={["一覧", "カード"].map((value) => ({ label: value, value }))}
        defaultValue="一覧"
      />
      <Toggle defaultPressed>自分の申請</Toggle>
      <ToggleGroup.Root defaultValue={["a"]}>
        <ToggleGroup.Item value="a">左</ToggleGroup.Item>
        <ToggleGroup.Item value="b">右</ToggleGroup.Item>
      </ToggleGroup.Root>
    </div>
  ));
  const highlight = getComputedStyle(root.querySelector("i")).backgroundColor;
  const filled = () =>
    [...root.querySelectorAll('[data-part="item"], button')]
      .filter((e) => getComputedStyle(e).backgroundColor === highlight)
      .map((e) => e.textContent);
  await expect.poll(filled).toEqual(["一覧", "自分の申請", "左"]);
});

test("ハイコントラスト表示でも、Slider の選択した範囲と、PinInput の入力中のマスがわかる", async () => {
  await emulateMedia({ "forced-colors": "active" });
  const root = mount(() => (
    <div>
      <i style={{ backgroundColor: "Highlight" }} />
      <Slider aria-label="音量" defaultValue={[40]} />
      <PinInput aria-label="認証コード" defaultValue="12" />
    </div>
  ));
  const style = (selector, pseudo) => getComputedStyle(root.querySelector(selector), pseudo);
  const control = '[data-scope="slider"][data-part="control"]';
  expect(style(control, "::after").backgroundColor).toBe(style("i").backgroundColor);
  expect(style(control, "::before").outlineStyle).toBe("solid");
  // 透明な入力欄に、システムの文字色が付くと、マスの文字と二重に見える
  const input = root.querySelector('[data-scope="pin-input"] input');
  expect(getComputedStyle(input).color).toBe("rgba(0, 0, 0, 0)");
  input.focus();
  await expect.poll(() => style("[data-active]").outlineStyle).toBe("solid");
});
