// FileUpload の、自分たちで書いた動き。React 版と Hono 版に、同じ内容をそれぞれ確認する
import "@design-css/styles/file-upload.css";
import { mount } from "#lib";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { details, file, input, names, state, upload } from "./files";
import { Action, Controlled, Disabled, Form, Refused } from "./scenes";

const button = (name) => page.getByRole("button", { name });
const output = () => page.getByRole("status").element().textContent;

test("画像は、縮小した画像を表示する", async () => {
  mount(Form);
  const canvas = Object.assign(document.createElement("canvas"), { width: 3, height: 2 });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve));
  await upload(new File([blob], "写真.png", { type: "image/png" }), file("a.pdf"));
  await expect
    .poll(() => [...document.images].map((e) => [e.naturalWidth, e.checkVisibility()]))
    .toEqual([[3, true]]);
});

test("受け付けない理由を読み上げる場所に表示し、1 件ずつ消せる。理由の文は使う側が変えられる", async () => {
  mount(Form);
  await expect.element(page.getByLabelText("領収書")).toBeInTheDocument();
  // 理由を表示する前から置いておかないと、読み上げない
  const live = document.querySelector('[aria-live="polite"]');
  await upload(file("a.pdf"), file("b.txt", { type: "text/plain" }), file("c.pdf", { size: 2049 }));
  await expect.poll(state).toEqual([["a.pdf"], ["b.txt", "c.pdf"], ["a.pdf"]]);
  expect(details("rejected")).toEqual([
    "この形式のファイルは選択できません。",
    "c.pdf は大きすぎます",
  ]);
  expect(live.querySelectorAll('[data-type="rejected"]')).toHaveLength(2);
  await button("b.txt を削除").click();
  await expect.poll(state).toEqual([["a.pdf"], ["c.pdf"], ["a.pdf"]]);
});

test("ボタンで選択の画面を開き、キャンセルすると元のまま残り、同じ名前で中身の違うファイルも選択できる", async () => {
  mount(Form);
  await upload(file("a.pdf"));
  await expect.poll(state).toEqual([["a.pdf"], [], ["a.pdf"]]);
  // 画面は開かずに、開いた直後と、閉じたあとの中身を見る。空にしないと、同じ名前のファイルで change が発火しない
  const onClick = vi.fn((event) => event.preventDefault());
  input().addEventListener("click", onClick, { once: true });
  await page.getByText("ファイルを選択").click();
  expect(onClick).toHaveBeenCalledOnce();
  expect(state()).toEqual([["a.pdf"], [], []]);
  input().dispatchEvent(new Event("cancel", { bubbles: true }));
  expect(state()).toEqual([["a.pdf"], [], ["a.pdf"]]);
  await upload(file("a.pdf", { size: 20 }));
  await expect.poll(() => details("accepted")).toEqual(["10 B", "20 B"]);
});

test("削除すると、次、前、選択のボタンの順にフォーカスを移す", async () => {
  mount(Form);
  await upload(file("a.pdf"), file("b.pdf"), file("c.pdf"));
  await expect.element(button("b.pdf を削除")).toBeVisible();
  button("b.pdf を削除").element().focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(button("c.pdf を削除")).toHaveFocus();
  expect(state()).toEqual([["a.pdf", "c.pdf"], [], ["a.pdf", "c.pdf"]]);
  await userEvent.keyboard("{Enter}");
  await expect.element(button("a.pdf を削除")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByLabelText("領収書")).toHaveFocus();
  expect(state()).toEqual([[], [], []]);
});

test("リセットするとすべて消え、続けて選択できる", async () => {
  mount(Form);
  await upload(file("a.pdf"), file("b.txt", { type: "text/plain" }));
  await expect.poll(state).toEqual([["a.pdf"], ["b.txt"], ["a.pdf"]]);
  await button("リセット").click();
  await expect.poll(state).toEqual([[], [], []]);
  await upload(file("a.pdf"));
  await expect.poll(state).toEqual([["a.pdf"], [], ["a.pdf"]]);
});

test("必須の欄が空のままでは送信できず、選択すると送信できる", async () => {
  mount(Action);
  await button("送信").click();
  await expect.element(page.getByLabelText("領収書")).toHaveFocus();
  expect(input().validity.valueMissing).toBe(true);
  await upload(file("a.pdf"));
  await expect.poll(state).toEqual([["a.pdf"], [], ["a.pdf"]]);
  await button("送信").click();
  // 空のまま送信していれば、先頭に空の記録が残る
  await expect.poll(output).toBe("a.pdf(10)");
});

test("form action で 2 回送信しても、ファイルが残る", async () => {
  mount(Action);
  await upload(file("a.pdf"));
  for (const sent of ["a.pdf(10)", "a.pdf(10) / a.pdf(10)"]) {
    await button("送信").click();
    await expect.poll(output).toBe(sent);
    await expect.poll(state).toEqual([["a.pdf"], [], ["a.pdf"]]);
  }
});

/** ドラッグのイベントを送り、preventDefault されたかを返す。files が空なら、文字のドラッグにする */
const drag = (element, type, files, position) => {
  const dataTransfer = new DataTransfer();
  for (const item of files) dataTransfer.items.add(item);
  if (!files.length) dataTransfer.setData("text/plain", "文字");
  return !element.dispatchEvent(
    new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer, ...position }),
  );
};
const zone = () => document.querySelector('[data-part="dropzone"]');
const isDragging = () => zone().hasAttribute("data-dragging");

test("ファイルを重ねると受け取れる表示にし、外に出ると戻す。ドロップしたファイルは一覧に足す", async () => {
  mount(Form);
  await expect.poll(zone).not.toBeNull();
  const pdf = file("a.pdf");
  expect(drag(zone(), "dragover", [pdf])).toBe(true);
  await expect.poll(isDragging).toBe(true);
  // 中の要素に移っただけでも、dragleave は届く
  const { left, top } = zone().getBoundingClientRect();
  drag(zone(), "dragleave", [pdf], { clientX: left + 5, clientY: top + 5 });
  await upload(file("b.pdf"));
  await expect.poll(() => names("accepted")).toEqual(["b.pdf"]);
  expect(isDragging()).toBe(true);
  drag(zone(), "dragleave", [pdf], { clientX: 0, clientY: 0 });
  await expect.poll(isDragging).toBe(false);

  drag(zone(), "dragover", [pdf]);
  await expect.poll(isDragging).toBe(true);
  drag(zone(), "drop", [pdf, file("c.txt", { type: "text/plain" })]);
  await expect.poll(state).toEqual([["b.pdf", "a.pdf"], ["c.txt"], ["b.pdf", "a.pdf"]]);
  expect(isDragging()).toBe(false);
});

test("文字と無効な欄は受け取らず、外にドロップしてもファイルを開かない", async () => {
  mount(Disabled);
  await expect.poll(zone).not.toBeNull();
  const disabled = zone();
  // ブラウザがファイルを開かないように止める。Hono 版では、描画の次のフレームから止める
  await expect.poll(() => drag(document.body, "drop", [file("a.pdf")])).toBe(true);
  expect(drag(disabled, "dragover", [file("a.pdf")])).toBe(true);
  expect(drag(disabled, "drop", [file("a.pdf")])).toBe(true);

  const enabled = mount(Form);
  await expect.poll(() => enabled.querySelector('[data-part="dropzone"]')).not.toBeNull();
  const target = enabled.querySelector('[data-part="dropzone"]');
  expect(drag(target, "dragover", [])).toBe(false);
  drag(target, "drop", [file("b.pdf")]);
  await expect.poll(() => names("accepted")).toEqual(["b.pdf"]);
  expect([disabled, target].map((e) => e.hasAttribute("data-dragging"))).toEqual([false, false]);
});

test("大きさ、重複、件数で受け付けない理由を、標準の文で表示する", async () => {
  mount(Controlled);
  await expect.poll(zone).not.toBeNull();
  // 重複は更新日時も比べる。選択の操作では日時が変わるので、ドロップで渡す
  drag(zone(), "drop", [file("a.pdf")]);
  await expect.poll(() => names("accepted")).toEqual(["a.pdf"]);
  const large = file("large.pdf", { size: 2049 });
  drag(zone(), "drop", [large, file("a.pdf"), file("b.pdf"), file("c.pdf")]);
  await expect.poll(() => names("rejected")).toEqual(["large.pdf", "a.pdf", "c.pdf"]);
  expect(details("rejected")).toEqual([
    "上限の 2 KB を超えています。",
    "同じファイルを選択済みです。",
    "選択できるファイルは 2 件までです。",
  ]);
});

test("使う側が変更を断ると、一覧にも送信される中身にも残らない", async () => {
  mount(Refused);
  for (const calls of ["1", "2"]) {
    await upload(file("a.pdf"));
    await expect.poll(output).toBe(calls);
    expect(state()).toEqual([[], [], []]);
  }
});

test("使う側が値を持つと、変更を受け取り、使う側の値と同じファイルを送信する", async () => {
  mount(Controlled);
  await upload(file("a.pdf"), file("b.pdf", { size: 20 }), file("c.txt", { type: "text/plain" }));
  const changes = page.getByTestId("changes");
  await expect.element(changes).toHaveTextContent("a.pdf,b.pdf | c.txt");
  await button("送信").click();
  await expect.poll(output).toBe("a.pdf(10),b.pdf(20)");
  // 使う側だけが値を変える
  await button("先頭を外す").click();
  await expect.poll(state).toEqual([["b.pdf"], ["c.txt"], ["b.pdf"]]);
  await button("送信").click();
  await expect.poll(output).toBe("b.pdf(20)");
  await button("b.pdf を削除").click();
  await expect.element(changes).toHaveTextContent("a.pdf,b.pdf | c.txt / | c.txt");
  await expect.poll(state).toEqual([[], ["c.txt"], []]);
});
