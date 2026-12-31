// Combobox の Tab・すぐあとに続く入力・日本語の変換
import "@design-css/styles/combobox.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { button, clickOutside } from "../field/actions";
import { compose, confirm, pressLikeSafari, pressWhileComposing } from "../lib/composition";
import { highlighted, input, options, search, slowFrames, state } from "./actions";
import { Basic, Composed, Controlled } from "./scenes";

const output = () => document.querySelector("output").textContent;
/** 入力欄にイベントを送る。ブラウザの標準の動作は起きない */
const press = (key, init) =>
  input()
    .element()
    .dispatchEvent(
      new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true, ...init }),
    );
const insert = (text) => document.execCommand("insertText", false, text);

test("Tab でも、選択しない場合がある", async () => {
  mount(() => (
    <div style={{ paddingTop: 40 }}>
      <button type="button">前</button>
      <Controlled />
      <Composed label="複数" multiple tags defaultValue={["suzuki"]} />
      <Composed label="自由" allowCustomValue />
    </div>
  ));
  // 文字を入力していない
  await input().click();
  await userEvent.keyboard("{ArrowDown}{Tab}");
  await expect.poll(() => [output(), ...state()]).toEqual(["", "佐藤", false]);
  // 前の欄に戻る
  await search("すず", "鈴木");
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  await expect.poll(() => [output(), ...state()]).toEqual(["", "佐藤", false]);
  // 日本語の変換中
  await search("すず", "鈴木");
  pressLikeSafari(input().element(), "Tab");
  expect([output(), ...state()]).toEqual(["", "すず", true]);
  await userEvent.keyboard("{Escape}");
  // 選択済みの候補は、選択し直すと外れる
  await search("すず", "鈴木", "複数");
  await userEvent.keyboard("{Tab}");
  await expect.poll(() => state("複数")).toEqual(["", false]);
  expect(document.querySelectorAll('[data-scope="tag"][data-part="root"]')).toHaveLength(1);
  // 候補にない文字を許可する欄では、入力した文字を残す
  await search("すず", "鈴木", "自由");
  await userEvent.keyboard("{Tab}");
  await expect.poll(() => state("自由")).toEqual(["すず", false]);
});

// e1a5f56: フォーカスが移らない Alt+Tab（Firefox と Windows）でも、候補が選択された
test("フォーカスが移らない Alt+Tab では選択せず、あとで欄を離れても選択しない", async () => {
  mount(Controlled);
  await search("すず", "鈴木");
  press("Tab", { altKey: true });
  // 選択する条件は、次のタスクで取り消される
  await new Promise((resolve) => setTimeout(resolve));
  expect([output(), ...state()]).toEqual(["", "すず", true]);
  await clickOutside();
  await expect.poll(() => [output(), ...state()]).toEqual(["", "佐藤", false]);
});

// f69863b: 入力してすぐ Tab を押すと、一覧が開いたまま残り、次の欄に重なった
test("一覧を開いてすぐ Tab を押しても、選択して閉じる", async () => {
  mount(Basic);
  await expect.element(input()).toBeVisible();
  // Zag.js がフォーカスの移動を検知し始める前に、Tab が届くようにする
  slowFrames(300);
  await search("すず", "鈴木");
  await userEvent.keyboard("{Tab}");
  await expect.element(button("次")).toHaveFocus();
  await expect.poll(() => state()).toEqual(["鈴木", false]);
});

// fe84467: 開いた直後に入力すると、絞り込みで消えた候補が強調されたままで、Enter で選択できなかった
test.each([
  ["入力して", () => insert("すず")],
  [
    "日本語の変換を確定して",
    async () => {
      await compose("すず");
      await confirm("すず");
    },
  ],
])("クリックで開いた直後に%s Enter を押すと、絞り込んだ候補を選択する", async (_, write) => {
  mount(Controlled);
  await expect.poll(() => state()).toEqual(["佐藤", false]);
  // 選択中の候補の強調が、入力のあとに行われるようにする
  const restore = slowFrames(200);
  await input().click();
  await expect.poll(() => state()[1]).toBe(true);
  input().element().select();
  await write();
  await expect.poll(options).toEqual(["鈴木"]);
  restore();
  // 遅らせた処理が終わるのを待つ
  await new Promise((resolve) => setTimeout(resolve, 250));
  await expect.poll(highlighted).toEqual(["鈴木"]);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => [output(), ...state()]).toEqual(["[suzuki]", "鈴木", false]);
});

// 絞り込みは、閉じたあとに遅れて解除する（50fec8c）。その前に開き直したときは、解除しない
test("Esc で閉じてすぐ入力しても、文字が残り、候補を絞り込む", async () => {
  mount(Controlled);
  await search("すず", "鈴木");
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => state()).toEqual(["佐藤", false]);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(highlighted).toEqual(["佐藤"]);
  press("Escape");
  input().element().select();
  insert("い");
  await expect.poll(() => [...state(), options()]).toEqual(["い", true, ["伊藤"]]);
  // 遅れて行う処理が終わっても、変わらない
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect([...state(), options()]).toEqual(["い", true, ["伊藤"]]);
});

test("日本語の変換中も絞り込み、確定の Enter では選択しない", async () => {
  mount(Basic);
  await input().click();
  await compose("す");
  await compose("すずき");
  await expect.poll(() => [...state(), options()]).toEqual(["すずき", true, ["鈴木"]]);
  await pressWhileComposing("Enter", () => confirm("鈴木"));
  await expect.poll(highlighted).toEqual(["鈴木"]);
  expect(state()).toEqual(["鈴木", true]);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => state()).toEqual(["鈴木", false]);
});

test("Safari で変換を確定する Enter では、選択も取り消しもしない", async () => {
  mount(Controlled);
  await search("すず", "鈴木");
  pressLikeSafari(input().element());
  expect([output(), ...state()]).toEqual(["", "すず", true]);
  await userEvent.fill(input(), "zzz");
  await expect.poll(options).toEqual([]);
  pressLikeSafari(input().element());
  expect([output(), ...state()]).toEqual(["", "zzz", true]);
});
