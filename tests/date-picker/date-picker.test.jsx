// DatePicker の、自分たちで書いた動き。React 版と Hono 版に、同じ内容をそれぞれ確認する
import "@design-css/styles/date-picker.css";
import "@design-css/styles/dialog.css";
import { mount } from "#lib";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { pressLikeSafari } from "../lib/composition.js";
import { setClock } from "../lib/device.js";
import {
  button,
  calendar,
  cells,
  closed,
  day,
  enter,
  focused,
  input,
  open,
  pressTrigger,
  part,
  select,
  title,
} from "./calendar";
import {
  Controlled,
  Empty,
  Form,
  Handlers,
  InDialog,
  Limited,
  Range,
  Refused,
  Single,
} from "./scenes";

// 世界のほとんどの地域で 12 月 29 日になる時刻
beforeEach(() => void vi.setSystemTime("2026-12-29T03:00:00Z"));
afterEach(() => void vi.useRealTimers());

const output = () => page.getByRole("status").element().textContent;
const shown = (name) => input(name).element().value;

test("入力の途中は値を変えず、Enter か欄を離れたときに確定する。日付でない文字は元の値に戻す", async () => {
  mount(Controlled);
  const state = () => [shown("請求日"), output()];
  await input("請求日").fill("2026/12/2");
  await expect.poll(state).toEqual(["2026/12/2", "2026-12-28"]);
  await userEvent.keyboard("5{Enter}");
  await expect.poll(state).toEqual(["2026/12/25", "2026-12-25"]);
  await enter("請求日", "2027年1月5日");
  await expect.poll(state).toEqual(["2027/01/05", "2027-01-05"]);
  await input("請求日").fill("あした");
  await userEvent.keyboard("{Enter}");
  await expect.poll(state).toEqual(["2027/01/05", "2027-01-05"]);
  await enter("請求日", "2027/2/30");
  await expect.poll(state).toEqual(["2027/01/05", "2027-01-05"]);
});

test("途中に文字を入れても、カーソルが末尾に動かない", async () => {
  mount(Controlled);
  const field = input("請求日");
  await field.click();
  field.element().setSelectionRange(3, 3);
  await userEvent.keyboard("x");
  await expect.element(field).toHaveValue("202x6/12/28");
  for (let frame = 0; frame < 3; frame++) await new Promise(requestAnimationFrame);
  expect(field.element().selectionStart).toBe(4);
});

test("すべて消すとすぐに解除する。使う側が値を変えると、入力の途中の文字を消す", async () => {
  mount(Controlled);
  await input("請求日").fill("");
  await expect.poll(output).toBe("");
  await expect.element(input("請求日")).toHaveFocus();
  await input("請求日").fill("2027/01");
  await button("別の値にする").click();
  await expect.poll(() => [shown("請求日"), output()]).toEqual(["2027/03/05", "2027-03-05"]);
});

// Safari は、変換を確定する Enter を isComposing が false、keyCode が 229 で送る。入力の途中の文字が元の値に戻っていた
test("Safari で変換を確定する Enter では、入力を確定しない", async () => {
  mount(Single);
  const field = input("支払期限");
  await field.fill("2027年");
  pressLikeSafari(field.element());
  await userEvent.keyboard("1");
  await expect.element(field).toHaveValue("2027年1");
  await userEvent.keyboard("{Enter}");
  await expect.element(field).toHaveValue("2026/12/28");
});

test("英語の環境でも、見出し、曜日、日の名前を日本語で表示する。月の移動を読み上げに伝える", async () => {
  expect(navigator.language).toBe("en-US");
  mount(Single);
  await open("支払期限");
  expect([title(), focused()]).toEqual(["2026年12月", "2026-12-28"]);
  expect([...calendar().querySelectorAll("th")].map((e) => e.textContent).join("")).toBe(
    "日月火水木金土",
  );
  // 2026 年 12 月 28 日は月曜日
  expect(day("2026-12-28").closest("td").cellIndex).toBe(1);
  await expect.element(day("2026-12-28")).toHaveAccessibleName("2026年12月28日月曜日、選択中");
  await expect.element(day("2026-12-29")).toHaveAccessibleName("2026年12月29日火曜日、今日");
  await expect.element(calendar().querySelector("table")).toHaveAccessibleName("2026年12月");

  // 月を移っても読み上げなかった。要素を作り直すと、読み上げないことがある
  const live = calendar().querySelector('[aria-live="polite"]');
  await button("次の月").click();
  await expect.poll(title).toBe("2027年1月");
  expect([live.isConnected, live.textContent]).toEqual([true, "2027年1月"]);
});

// Zag.js の標準は UTC なので、タイムゾーンを渡さないと、日本の朝は前の日を今日とする
test("日本の 0:30 に開いても、今日の印とフォーカスが正しい日に付き、選択した日がずれない", async () => {
  await setClock("Asia/Tokyo", "2026-12-29T00:30:00+09:00");
  mount(Empty);
  await open("支払期限");
  const marked = [...calendar().querySelectorAll("[data-today]")].map((e) => e.dataset.value);
  expect([marked, focused()]).toEqual([["2026-12-29"], "2026-12-29"]);
  await select("2026-12-29");
  await expect.element(input("支払期限")).toHaveValue("2026/12/29");
});

test("入力した直後に開くと、入力した日の月を表示する", async () => {
  mount(Single);
  await input("支払期限").fill("2026/11/05");
  await open("支払期限");
  await expect.poll(() => [title(), focused()]).toEqual(["2026年11月", "2026-11-05"]);
});

test("見出しで日、月、年の表を切り替え、選択すると日の表に戻る", async () => {
  mount(Single);
  await open("支払期限");
  await userEvent.click(part("view-trigger"));
  await expect.poll(title).toBe("2026年");
  expect(cells()).toEqual(Array.from({ length: 12 }, (_, index) => `${index + 1}月`));
  await userEvent.click(part("view-trigger"));
  await expect.poll(title).toBe("2020年〜2029年");
  expect(cells()).toEqual(Array.from({ length: 10 }, (_, index) => `${2020 + index}年`));
  await page.getByText("2028年", { exact: true }).click();
  await expect.poll(title).toBe("2028年");
  await page.getByText("2月", { exact: true }).click();
  await expect.poll(title).toBe("2028年2月");
  await select("2028-02-29");
  await expect.element(input("支払期限")).toHaveValue("2028/02/29");
  await closed();
});

const period = () => [shown("期間 開始日"), shown("期間 終了日")];

test("期間はカレンダーで 2 日を選択し、早い方が開始日になる", async () => {
  mount(Range);
  await open("期間");
  await select("2026-12-10");
  await expect.poll(period).toEqual(["2026/12/10", ""]);
  await select("2026-12-20");
  await expect.poll(period).toEqual(["2026/12/10", "2026/12/20"]);
  await closed();
  await open("期間");
  await select("2026-12-25");
  await expect.poll(period).toEqual(["2026/12/25", ""]);
  await select("2026-12-05");
  await expect.poll(period).toEqual(["2026/12/05", "2026/12/25"]);
});

test("入力した期間の前後が逆になっても入れ替えず、エラーにする", async () => {
  mount(Range);
  await enter("期間 開始日", "2027/1/10");
  await enter("期間 終了日", "2026/12/25");
  const message = () => input("期間 終了日").element().validationMessage;
  await expect.poll(message).toBe("終了日には、開始日以降の日付を入力してください。");
  expect(period()).toEqual(["2027/01/10", "2026/12/25"]);
  // 同じ日はエラーにしない
  await enter("期間 終了日", "2027/1/10");
  await expect.poll(message).toBe("");
  expect(period()).toEqual(["2027/01/10", "2027/01/10"]);
});

test("終了日だけの期間は、カレンダーで開始日を選択すると閉じる", async () => {
  mount(Range);
  await enter("期間 終了日", "2027/1/20");
  await expect.poll(period).toEqual(["", "2027/01/20"]);
  await open("期間");
  await select("2027-01-05");
  await expect.poll(period).toEqual(["2027/01/05", "2027/01/20"]);
  await closed();
});

test("期間の途中で閉じて空にしたあとも、1 日目では閉じない", async () => {
  mount(Range);
  await open("期間");
  await select("2026-12-10");
  await expect.poll(period).toEqual(["2026/12/10", ""]);
  await userEvent.keyboard("{Escape}");
  await closed();
  await enter("期間 開始日", "");
  await expect.poll(period).toEqual(["", ""]);
  await open("期間");
  await select("2026-12-15");
  await expect.poll(period).toEqual(["2026/12/15", ""]);
  await select("2026-12-18");
  await expect.poll(period).toEqual(["2026/12/15", "2026/12/18"]);
  await closed();
});

test("範囲の外の日付を入力すると元の値に戻す。最初から外にある値は変えない", async () => {
  mount(Limited);
  await enter("納品日", "2026/11/14");
  await expect.element(input("納品日")).toHaveValue("2026/12/28");
  await enter("納品日", "2026/11/15");
  await expect.element(input("納品日")).toHaveValue("2026/11/15");
  await open("旧契約の納品日");
  expect(title()).toBe("2026年9月");
  await userEvent.keyboard("{Escape}");
  await closed();
  await expect.element(input("旧契約の納品日")).toHaveValue("2026/09/30");
});

test("カレンダーでは、範囲の外の日を選択できず、範囲のない月に移れない", async () => {
  mount(Limited);
  await enter("納品日", "2026/11/20");
  await open("納品日");
  await expect.element(button("前の月")).toBeDisabled();
  await expect.element(button("次の月")).toBeEnabled();
  await expect.element(day("2026-11-14")).toHaveAccessibleName("2026年11月14日土曜日、選択不可");
  await userEvent.click(day("2026-11-14"), { force: true });
  await userEvent.click(part("view-trigger"));
  await expect.poll(title).toBe("2026年");
  expect(cells()).toEqual(["11月", "12月"]);
  await expect.element(input("納品日")).toHaveValue("2026/11/20");
});

test("使う側が変更を断ると、入力でもカレンダーでも元の値に戻る", async () => {
  mount(Refused);
  const state = () => [shown("請求日"), output()];
  for (const calls of ["1", "2"]) {
    await enter("請求日", "2026/12/20");
    await expect.poll(state).toEqual(["2026/12/10", calls]);
  }
  for (const calls of ["3", "4"]) {
    await open("請求日");
    await select("2026-12-15");
    await closed();
    await expect.poll(state).toEqual(["2026/12/10", calls]);
  }
});

test("使う側の ref と処理を呼び、ボタンの処理で preventDefault すると開かない", async () => {
  mount(Handlers);
  await button("開かないボタン").click();
  await input("入力欄").fill("2026/12/2");
  await userEvent.keyboard("{F2}");
  input("入力欄").element().blur();
  await expect.poll(output).toBe("入力 2026/12/2,キー input,離れる");
  await expect.element(input("入力欄")).toHaveValue("2026/12/02");
  expect(calendar()).toBeNull();
});

test("Enter の 1 回目は確定だけで、2 回目に送信する。入力してすぐ送信ボタンを押しても、入力した日付を送信する", async () => {
  mount(Form);
  await input("発行日").fill("2026/12/3");
  await userEvent.keyboard("{Enter}");
  await expect.element(input("発行日")).toHaveValue("2026/12/03");
  await userEvent.keyboard("{Enter}");
  await expect.poll(output).toBe("issued=2026-12-03&period=&period=");
  await input("発行日").fill("2026/12/4");
  await button("送信").click();
  await expect
    .poll(output)
    .toBe("issued=2026-12-03&period=&period= / issued=2026-12-04&period=&period=");
});

test("リセットで最初の値に戻る。必須の欄が空のときと、期間の前後が逆のときは送信しない", async () => {
  mount(Form);
  await enter("発行日", "2026/12/20");
  await input("期間 開始日").fill("2026/12/");
  await button("リセット").click();
  await expect.poll(() => [shown("発行日"), ...period()]).toEqual(["2026/12/01", "", ""]);
  await button("送信").click();
  const first = "issued=2026-12-01&period=&period=";
  await expect.poll(output).toBe(first);

  await input("発行日").fill("");
  await button("送信").click();
  expect(input("発行日").element().validity.valueMissing).toBe(true);
  await enter("発行日", "2026/12/3");
  await enter("期間 開始日", "2026/12/20");
  await enter("期間 終了日", "2026/12/10");
  await button("送信").click();
  await enter("期間 終了日", "2026/12/31");
  await button("送信").click();
  await expect
    .poll(output)
    .toBe(`${first} / issued=2026-12-03&period=2026-12-20&period=2026-12-31`);
});

// 背面を押すと Dialog まで閉じて、入力した内容が消えていた
test("Dialog の中では、Esc と背面のクリックでカレンダーだけが閉じる", async () => {
  mount(InDialog);
  await button("日付の変更").click();
  await open("変更後の日付");
  const openedAt = performance.now();
  await userEvent.keyboard("{Escape}");
  await closed();
  await open("変更後の日付");
  // Dialog は、開いてから 0.5 秒の間、ダブルクリックの 2 回目とみなして背面のクリックを無視する。それが終わってから押す
  await expect.poll(() => performance.now() - openedAt).toBeGreaterThan(500);
  await userEvent.click(document.body, { position: { x: 5, y: 5 }, force: true });
  await closed();
  await open("変更後の日付");
  await select("2026-12-10");
  await expect.element(input("変更後の日付")).toHaveValue("2026/12/10");
  await closed();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

test("Enter を押し続けても開くだけで、離してから押すと選択する", async () => {
  mount(Empty);
  await pressTrigger("支払期限", "{Enter>20/}");
  await expect.element(input("支払期限")).toHaveValue("");
  await userEvent.keyboard("{Enter}");
  await expect.element(input("支払期限")).toHaveValue("2026/12/29");
});
