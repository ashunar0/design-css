// 長押しで 2 回以上実行されたり、開いた先のボタンまで実行されたりしないことの確認
import "@design-css/styles/button.css";
import "@design-css/styles/combobox.css";
import "@design-css/styles/dialog.css";
import "@design-css/styles/menu.css";
import "@design-css/styles/popover.css";
import "@design-css/styles/select.css";
import "@design-css/styles/tag.css";
import { mount } from "#lib";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Buttons, Openers } from "./scenes";

const button = (name) => page.getByRole("button", { name, exact: true });
const combobox = (name) => page.getByRole("combobox", { name, exact: true });
const counts = () => JSON.parse(document.querySelector("output").textContent);
const press = async (locator, keys) => {
  await expect.element(locator).toBeVisible();
  locator.element().focus();
  await userEvent.keyboard(keys);
};

// c7de97f: 押し続けると何度も実行され、開いた先のボタンまで実行された
test("Enter を押し続けても、1 回だけ実行する。複数行の入力欄は改行を続ける", async () => {
  mount(Buttons);
  await press(button("計算"), "{Enter>6/}");
  await press(page.getByRole("link", { name: "リンク" }), "{Enter>6/}");
  await press(button("送信"), "{Enter>6/}");
  expect(counts()).toEqual({ 計算: 1, リンク: 1, 送信: 1 });
  await press(button("Aを外す"), "{Enter>6/}");
  expect(document.querySelectorAll('[data-part="remove"]')).toHaveLength(2);
  await press(page.getByLabelText("備考"), "{Enter>6/}");
  await expect.element(page.getByLabelText("備考")).toHaveValue("\n".repeat(6));
});

test.each([
  ["Dialog", "{Enter>10/}", button("Dialog"), page.getByRole("dialog")],
  ["alertdialog", "{Enter>11/}", button("alertdialog"), page.getByRole("alertdialog")],
  ["Popover", "{Enter>10/}", button("Popover"), page.getByRole("dialog")],
  ["Menu（Enter）", "{Enter>10/}", button("Menu"), page.getByRole("menu")],
  ["Menu（Space）", "{ >10/}", button("Menu"), page.getByRole("menu")],
  ["Select", "{Enter>10/}", combobox("Select"), page.getByRole("listbox")],
])("%s を開いたまま押し続けても、開いた先を実行しない", async (_, keys, trigger, content) => {
  mount(Openers);
  await press(trigger, keys);
  await expect.element(content).toBeVisible();
  expect(counts()).toEqual({});
});

test("Combobox の候補を長押しで選択しても、フォームを送信しない", async () => {
  mount(Openers);
  await combobox("Combobox").fill("編集");
  await expect
    .element(page.getByRole("option", { name: "編集者" }))
    .toHaveAttribute("data-highlighted");
  await userEvent.keyboard("{Enter>10/}");
  await expect.element(combobox("Combobox")).toHaveValue("編集者");
  expect(counts()).toEqual({});
});

/** 負荷が高いときと同じく、次のフレームを遅らせる。戻り値の関数で、遅らせた分を動かす */
function holdFrames() {
  const frames = new Map();
  const { requestAnimationFrame } = window;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((run) => {
    const id = -1 - frames.size;
    frames.set(id, run);
    return id;
  });
  const cancel = vi
    .spyOn(window, "cancelAnimationFrame")
    .mockImplementation((id) => void frames.set(id, () => {}));
  return () => {
    window.requestAnimationFrame.mockRestore();
    cancel.mockRestore();
    requestAnimationFrame((time) => frames.forEach((run) => run(time)));
  };
}

// 1d6fe5d: 開いた直後に Enter を押すと、次の項目が選択されたり、フォームが送信されたりした
test("Menu を開いた直後の Enter で、最初の項目を実行する", async () => {
  mount(Openers);
  await expect.element(button("Menu")).toBeVisible();
  const release = holdFrames();
  await press(button("Menu"), "{ArrowDown}{Enter}");
  release();
  await expect.poll(counts).toEqual({ 編集: 1 });
  await expect.element(button("Menu")).toHaveAttribute("aria-expanded", "false");
});

test("Select を開いた直後の Enter で、最初の項目を選択する", async () => {
  mount(Openers);
  await expect.element(combobox("Select")).toBeVisible();
  const release = holdFrames();
  await press(combobox("Select"), "{ArrowDown}{Enter}");
  release();
  await expect.element(combobox("Select")).toHaveTextContent("管理者");
  await expect.element(combobox("Select")).toHaveAttribute("aria-expanded", "false");
});

test("Combobox を開いた直後の Enter で、フォームを送信しない", async () => {
  mount(Openers);
  await expect.element(combobox("Combobox")).toBeVisible();
  const release = holdFrames();
  await press(combobox("Combobox"), "{ArrowDown}{Enter}");
  release();
  await expect
    .element(page.getByRole("option", { name: "管理者" }))
    .toHaveAttribute("data-highlighted");
  expect(counts()).toEqual({});
  await userEvent.keyboard("{Enter}");
  await expect.element(combobox("Combobox")).toHaveValue("管理者");
  expect(counts()).toEqual({});
});
