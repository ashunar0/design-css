// signal をそのまま渡した値が、コンポーネントを描き直さずに反映される。
// React 版からの変換では、props をそのまま読む書き方などを見つけられない
import { mount } from "#lib";
import { Alert } from "#ui/alert";
import { Avatar } from "#ui/avatar";
import { Badge } from "#ui/badge";
import { Button } from "#ui/button";
import { Command } from "#ui/command";
import { Fieldset } from "#ui/fieldset";
import { FileUpload } from "#ui/file-upload";
import { Menu } from "#ui/menu";
import { Pagination } from "#ui/pagination";
import { PinInput } from "#ui/pin-input";
import { Progress } from "#ui/progress";
import { SegmentGroup } from "#ui/segment-group";
import { Sidebar } from "#ui/sidebar";
import { Slider } from "#ui/slider";
import { Splitter } from "#ui/splitter";
import { Steps } from "#ui/steps";
import { TagsInput } from "#ui/tags-input";
import { TimeInput } from "#ui/time-input";
import { Timeline } from "#ui/timeline";
import { Toggle } from "#ui/toggle";
import { ToggleGroup } from "#ui/toggle-group";
import { TreeView } from "#ui/tree-view";
import { signal } from "hono/jsx/signal";
import { expect, onTestFinished, test, vi } from "vitest";
import { change } from "./change";

const all = (selector) => [...document.querySelectorAll(selector)];
/** selector に一致する要素の、属性の値 */
const attributes = (selector, ...names) =>
  names.map((name) => document.querySelector(selector).getAttribute(name));

test("Button の loading と disabled", async () => {
  const [loading, disabled] = [signal(false), signal(false)];
  mount(() => (
    <Button loading={loading} disabled={disabled}>
      保存
    </Button>
  ));
  const state = () => attributes("button", "aria-busy", "aria-disabled", "disabled");
  await expect.poll(state).toEqual([null, null, null]);
  await change(() => (loading.value = true), state, ["true", "true", null]);
  await change(() => (loading.value = false), state, [null, null, null]);
  await change(() => (disabled.value = true), state, [null, null, ""]);
});

test("Pagination の page と count", async () => {
  const [page, count] = [signal(1), signal(50)];
  mount(() => (
    <Pagination.Root
      page={page}
      count={count}
      onPageChange={(details) => (page.value = details.page)}
    />
  ));
  const state = () =>
    all('[data-part="item"]').map((e) =>
      e.hasAttribute("aria-current") ? `[${e.textContent}]` : e.textContent,
    );
  await expect.poll(state).toEqual(["[1]", "2", "3", "4", "5"]);
  await change(() => (page.value = 4), state, ["1", "2", "3", "[4]", "5"]);
  await change(() => document.querySelector('[data-part="next-trigger"]').click(), state, [
    "1",
    "2",
    "3",
    "4",
    "[5]",
  ]);
  count.value = 20;
  await expect.poll(state).toEqual(["1", "[2]"]);
});

test("Progress の value", async () => {
  const value = signal(30);
  mount(() => <Progress label="取り込み" showValue value={value} />);
  const state = () => [
    ...attributes('[role="progressbar"]', "aria-valuenow"),
    ...attributes('[data-part="root"]', "data-state"),
    document.querySelector('[data-part="value-text"]').textContent,
  ];
  await expect.poll(state).toEqual(["30", "loading", "30%"]);
  await change(() => (value.value = 100), state, ["100", "complete", "100%"]);
  await change(() => (value.value = null), state, [null, "indeterminate", ""]);
});

test("SegmentGroup の value と disabled", async () => {
  const [value, disabled] = [signal("a"), signal(false)];
  const items = [
    { label: "一覧", value: "a" },
    { label: "カード", value: "b" },
  ];
  mount(() => <SegmentGroup label="表示" items={items} value={value} disabled={disabled} />);
  const state = () => all("input").map((e) => [e.checked, e.disabled]);
  await expect.poll(state).toEqual([
    [true, false],
    [false, false],
  ]);
  await change(() => (value.value = "b"), state, [
    [false, false],
    [true, false],
  ]);
  await change(() => (disabled.value = true), state, [
    [false, true],
    [true, true],
  ]);
});

test("Toggle と ToggleGroup の、オンかどうかと disabled", async () => {
  const [pressed, value, disabled] = [signal(false), signal(["b"]), signal(false)];
  mount(() => (
    <div>
      <Toggle pressed={pressed} disabled={disabled}>
        自分
      </Toggle>
      <ToggleGroup.Root
        value={value}
        disabled={disabled}
        onValueChange={(details) => (value.value = details.value)}
      >
        <ToggleGroup.Item value="a">左</ToggleGroup.Item>
        <ToggleGroup.Item value="b">右</ToggleGroup.Item>
      </ToggleGroup.Root>
    </div>
  ));
  const state = () => all("button").map((e) => `${e.getAttribute("aria-pressed")} ${e.disabled}`);
  await expect.poll(state).toEqual(["false false", "false false", "true false"]);
  await change(() => (pressed.value = true), state, ["true false", "false false", "true false"]);
  await change(() => all("button")[1].click(), state, ["true false", "true false", "false false"]);
  await change(() => (disabled.value = true), state, ["true true", "true true", "false true"]);
});

test("Slider・TimeInput・PinInput の値と、Fieldset の disabled", async () => {
  const [range, time, pin, disabled] = [
    signal([20, 80]),
    signal("09:30"),
    signal("12"),
    signal(false),
  ];
  mount(() => (
    <Fieldset.Root disabled={disabled}>
      <Slider aria-label="範囲" value={range} onValueChange={() => {}} />
      <TimeInput aria-label="時刻" value={time} />
      <PinInput aria-label="認証コード" length={3} value={pin} />
    </Fieldset.Root>
  ));
  const state = () => [
    ...all("input").map((e) => e.value),
    all('[data-part="cell"]').map((e) => e.textContent),
    document.querySelector("fieldset").disabled,
    document.querySelector('[data-scope="time-input"]').hasAttribute("data-disabled"),
  ];
  await expect.poll(state).toEqual(["20", "80", "09:30", "12", ["1", "2", ""], false, false]);
  const next = ["30", "80", "10:00", "345", ["3", "4", "5"]];
  const update = () => {
    range.value = [30, 80];
    time.value = "10:00";
    pin.value = "345";
  };
  await change(update, state, [...next, false, false]);
  await change(() => (disabled.value = true), state, [...next, true, true]);
});

test("TagsInput の value", async () => {
  const value = signal(["経費"]);
  mount(() => <TagsInput aria-label="キーワード" value={value} />);
  const state = () => all('[data-scope="tag"][data-part="root"]').map((e) => e.textContent);
  await expect.poll(state).toEqual(["経費"]);
  await change(
    () => (value.value = ["経費", "請求書"]),
    state,
    ["経費", "請求書"],
    ["Root", "Remove"],
  );
});

test("Avatar の src", async () => {
  // happy-dom は画像を読み込まず、最初から「読み込めなかった」とみなす
  const complete = vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(false);
  onTestFinished(() => complete.mockRestore());
  const src = signal("/a.png");
  mount(() => <Avatar name="山田" src={src} />);
  const state = () => [
    document.querySelector('[data-part="root"]').textContent,
    all("img").map((e) => e.getAttribute("src")),
  ];
  await expect.poll(state).toEqual(["山", ["/a.png"]]);
  const notify = (type) => document.querySelector("img").dispatchEvent(new Event(type));
  await change(() => notify("load"), state, ["", ["/a.png"]]);
  await change(() => (src.value = "/b.png"), state, ["山", ["/b.png"]]);
  await change(() => notify("error"), state, ["山", []]);
});

test("Sidebar の current と unread", async () => {
  const [current, unread] = [signal(false), signal(true)];
  mount(() => (
    <Sidebar.Content>
      <Sidebar.Group>
        <Sidebar.MenuItem>
          <Sidebar.MenuButton href="#a" current={current} unread={unread}>
            請求書
          </Sidebar.MenuButton>
        </Sidebar.MenuItem>
      </Sidebar.Group>
    </Sidebar.Content>
  ));
  const state = () => attributes("a", "aria-current", "aria-description");
  await expect.poll(state).toEqual([null, "未読あり"]);
  await change(() => (current.value = true), state, ["page", "未読あり"]);
  await change(() => (unread.value = false), state, ["page", null]);
});

test("Timeline の state", async () => {
  const value = signal("current");
  mount(() => (
    <Timeline>
      <Timeline.Item state={value}>承認</Timeline.Item>
    </Timeline>
  ));
  const state = () => attributes('[data-part="item"]', "data-state", "aria-current");
  await expect.poll(state).toEqual(["current", "step"]);
  await change(() => (value.value = "done"), state, ["done", null]);
});

test("Badge の tone", async () => {
  const tone = signal("warning");
  mount(() => <Badge tone={tone}>状態</Badge>);
  const state = () => attributes('[data-scope="badge"]', "data-tone");
  await expect.poll(state).toEqual(["warning"]);
  await change(() => (tone.value = "success"), state, ["success"]);
});

test("Alert の tone", async () => {
  const tone = signal("warning");
  mount(() => <Alert tone={tone} title="お知らせ" />);
  const state = () => attributes('[data-scope="alert"]', "data-tone");
  await expect.poll(state).toEqual(["warning"]);
  await change(() => (tone.value = "success"), state, ["success"]);
});

test("Steps の step", async () => {
  const step = signal(0);
  mount(() => <Steps steps={["選択", "確認", "完了"]} step={step} />);
  const state = () => [
    all("li").findIndex((e) => e.querySelector("[aria-current]")),
    all("li[data-complete]").length,
  ];
  await expect.poll(state).toEqual([0, 0]);
  // 完了した段階に、読み上げ用の「完了」を足す
  await change(() => (step.value = 1), state, [1, 1], ["VisuallyHidden"]);
  await change(() => (step.value = 0), state, [0, 0]);
});

test("FileUpload の acceptedFiles と disabled", async () => {
  const [files, disabled] = [signal([]), signal(false)];
  mount(() => <FileUpload aria-label="領収書" acceptedFiles={files} disabled={disabled} />);
  const state = () => [
    all('[data-part="item-name"]').map((e) => e.textContent),
    document.querySelector('input[type="file"]').disabled,
  ];
  await expect.poll(state).toEqual([[], false]);
  await change(
    () => (files.value = [new File(["1"], "a.txt")]),
    state,
    [["a.txt"], false],
    ["Item", "IconButton", "Button", "Icon", "Slot"],
  );
  await change(() => (disabled.value = true), state, [["a.txt"], true]);
  await change(() => (files.value = []), state, [[], true]);
});

test("Menu の項目の checked・value・disabled", async () => {
  const [checked, value, disabled] = [signal(false), signal("name"), signal(false)];
  mount(() => (
    <Menu.Root>
      <Menu.Trigger>表示</Menu.Trigger>
      <Menu.Content>
        <Menu.CheckboxItem value="grid" checked={checked} disabled={disabled}>
          枠線
        </Menu.CheckboxItem>
        <Menu.RadioItemGroup value={value}>
          <Menu.RadioItem value="name">名前順</Menu.RadioItem>
          <Menu.RadioItem value="date">日付順</Menu.RadioItem>
        </Menu.RadioItemGroup>
      </Menu.Content>
    </Menu.Root>
  ));
  const state = () => [
    all('[aria-checked="true"]').map((e) => e.textContent),
    all('[role^="menuitem"][aria-disabled="true"]').map((e) => e.textContent),
  ];
  await expect.poll(state).toEqual([["名前順"], []]);
  await change(() => (checked.value = true), state, [["枠線", "名前順"], []]);
  await change(() => (value.value = "date"), state, [["枠線", "日付順"], []]);
  await change(() => (disabled.value = true), state, [["枠線", "日付順"], ["枠線"]]);
});

test("Command の検索する文字と loading", async () => {
  const [inputValue, loading] = [signal(""), signal(false)];
  mount(() => (
    <Command
      aria-label="コマンド"
      items={[
        { label: "申請", value: "new" },
        { label: "承認", value: "approve" },
      ]}
      inputValue={inputValue}
      onInputValueChange={(details) => (inputValue.value = details.inputValue)}
      loading={loading}
    />
  ));
  const state = () => [
    document.querySelector("input").value,
    document.querySelectorAll('[role="option"]').length,
  ];
  await expect.poll(state).toEqual(["", 2]);
  inputValue.value = "承";
  await expect.poll(state).toEqual(["承", 1]);
  const busy = () => document.querySelector("[aria-busy='true']") !== null;
  expect(busy()).toBe(false);
  await change(() => (loading.value = true), busy, true, ["Spinner", "VisuallyHidden"]);
});

test("Splitter の size と disabled", async () => {
  const [size, disabled] = [signal([40, 60]), signal(false)];
  mount(() => (
    <Splitter.Root panels={[{ id: "a" }, { id: "b" }]} size={size}>
      <Splitter.Panel id="a">左</Splitter.Panel>
      <Splitter.ResizeTrigger id="a:b" disabled={disabled} />
      <Splitter.Panel id="b">右</Splitter.Panel>
    </Splitter.Root>
  ));
  const state = () => attributes('[role="separator"]', "aria-valuenow", "data-disabled");
  await expect.poll(state).toEqual(["40", null]);
  await change(() => (size.value = [70, 30]), state, ["70", null]);
  await change(() => (disabled.value = true), state, ["70", ""]);
});

test("TreeView の開閉・選択・項目", async () => {
  const [expanded, selected] = [signal([]), signal([])];
  const items = signal([
    { label: "経費", value: "a", children: [{ label: "交通費", value: "b" }] },
    { label: "雑費", value: "c" },
  ]);
  mount(() => (
    <TreeView aria-label="科目" items={items} expandedValue={expanded} selectedValue={selected} />
  ));
  const state = () => [
    ...attributes('[data-part="branch-control"]', "aria-expanded"),
    all('[aria-selected="true"]').map((e) => e.textContent),
  ];
  await expect.poll(state).toEqual(["false", []]);
  await change(() => (expanded.value = ["a"]), state, ["true", []]);
  await change(() => (selected.value = ["b"]), state, ["true", ["交通費"]]);
  items.value = [...items.value, { label: "売上", value: "d" }];
  await expect
    .poll(() => all('[role="treeitem"]').map((e) => e.textContent))
    .toEqual(["経費", "交通費", "雑費", "売上"]);
});
