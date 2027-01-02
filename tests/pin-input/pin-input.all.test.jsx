// PinInput の入力、移動、貼り付け、送信
import "../../designs/hisui.css";
import "@design-css/styles/pin-input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { Controlled, InForm, States } from "./scenes";

const field = page.getByRole("textbox", { name: "認証コード" });
const text = (id) => document.querySelector(`[data-testid="${id}"]`).textContent;
const value = () => text("value");
const cells = () => [...document.querySelectorAll('[data-part="cell"]')];
/** マスの文字。選択中のマスは [] で囲む */
const shown = () =>
  cells()
    .map((cell) =>
      cell.hasAttribute("data-active") ? `[${cell.textContent}]` : cell.textContent || "_",
    )
    .join("");

/** 貼り付ける。ブラウザの標準の動作までは起きないので、そのあとの入力も行う */
function paste(input, pasted) {
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", pasted);
  const event = new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true });
  if (!event.clipboardData?.getData("text"))
    Object.defineProperty(event, "clipboardData", { value: clipboardData });
  if (input.dispatchEvent(event)) document.execCommand("insertText", false, pasted);
}

test("数字だけを受け付け、全桁で 1 回伝える。途中の文字は置き換える", async () => {
  mount(Controlled);
  await field.click();
  await expect.poll(shown).toBe("[]___");
  await userEvent.keyboard("1a2");
  await expect.poll(value).toBe("12");
  await expect.poll(shown).toBe("12[]_");
  await userEvent.keyboard("34");
  await expect.poll(shown).toBe("123[4]");
  expect(text("completed")).toBe("1234");

  await userEvent.keyboard("{Home}{ArrowRight}");
  await expect.poll(shown).toBe("1[2]34");
  await userEvent.keyboard("x9");
  await expect.poll(shown).toBe("19[3]4");
  await userEvent.click(cells()[0], { force: true });
  await expect.poll(shown).toBe("[1]934");

  await userEvent.keyboard("{End}{Backspace}{Backspace}");
  await expect.poll(value).toBe("19");
  await page.getByRole("button", { name: "消去" }).click();
  await expect
    .poll(() =>
      cells()
        .map((cell) => cell.textContent)
        .join(""),
    )
    .toBe("");
});

test("Tab で移ると、次に入力するマスから始まる", async () => {
  mount(Controlled);
  await field.fill("12");
  await userEvent.click(page.getByRole("button", { name: "前" }));
  await userEvent.tab();
  await expect.element(field).toHaveFocus();
  await expect.poll(shown).toBe("12[]_");
  await userEvent.keyboard("3");
  await expect.poll(value).toBe("123");
});

test("空白やハイフン、全角を含むコードを貼り付けられる。全桁あれば、最初から入れる", async () => {
  mount(Controlled);
  await field.click();
  await userEvent.keyboard("99");
  await expect.poll(value).toBe("99");
  paste(field.element(), "１２-３４ ");
  await expect.poll(value).toBe("1234");
  paste(field.element(), "なし");
  await expect.poll(value).toBe("1234");
});

test("途中までの値は送信できない。Field の名前・補足文・必須が付き、リセットで空になる", async () => {
  mount(InForm);
  await expect.element(field).toBeRequired();
  await expect.element(field).toHaveAccessibleDescription("補足");
  await expect.element(field).toHaveAttribute("autocomplete", "one-time-code");
  await field.click();
  await userEvent.keyboard("123{Enter}");
  expect(field.element().validationMessage).toBe("4 桁で入力してください。");
  expect(sent()).toBe("");
  await userEvent.keyboard("4{Enter}");
  await expect.poll(sent).toBe("code=1234");
  await page.getByRole("button", { name: "リセット" }).click();
  await expect.element(field).toHaveValue("");
  await expect
    .poll(() =>
      cells()
        .map((cell) => cell.textContent)
        .join(""),
    )
    .toBe("");
});

test("伏せ字、無効、読み取り専用", async () => {
  mount(States);
  await expect.element(page.getByRole("textbox", { name: "無効" })).toBeDisabled();
  const locked = page.getByRole("textbox", { name: "読み取り専用" });
  await locked.click();
  // Backspace は押さない。WebKit では、素の読み取り専用の入力欄でも、前のページに戻る
  await userEvent.keyboard("9");
  await expect.element(locked).toHaveValue("1234");
  const masked = document.querySelector('input[type="password"]');
  expect(masked.nextElementSibling.textContent).toBe("●●");
});
