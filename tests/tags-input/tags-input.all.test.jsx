// TagsInput の追加、削除、送信
import "@design-css/styles/tags-input.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { sent } from "../field/form";
import { pressLikeSafari } from "../lib/composition.js";
import { Controlled, InForm, States } from "./scenes";

const field = page.getByRole("textbox", { name: "キーワード" });
const value = () => document.querySelector('[data-testid="value"]').textContent;

test("Enter、区切りの文字、欄を離れたときに追加する。重複は追加しない", async () => {
  mount(Controlled);
  await field.fill(" 請求書 ");
  await userEvent.keyboard("{Enter}");
  await expect.poll(value).toBe("経費|請求書");
  await expect.element(field).toHaveValue("");
  await expect.element(page.getByRole("status")).toHaveTextContent("「請求書」を追加しました。");

  await userEvent.keyboard("a,");
  await expect.poll(value).toBe("経費|請求書|a");
  await userEvent.keyboard("a{Enter}");
  await expect.element(page.getByRole("status")).toHaveTextContent("「a」は追加済みです。");
  await expect.element(field).toHaveValue("");

  await userEvent.keyboard("b");
  await page.getByRole("button", { name: "次" }).click();
  await expect.poll(value).toBe("経費|請求書|a|b");
});

test("変換を確定する Enter では追加しない（Safari の順番）", async () => {
  mount(Controlled);
  await field.fill("せいきゅう");
  pressLikeSafari(field.element());
  await expect.element(field).toHaveValue("せいきゅう");
  expect(value()).toBe("経費");
});

test("改行を含む文字を貼り付けると、分けて追加する", async () => {
  mount(Controlled);
  await field.click();
  const clipboardData = new DataTransfer();
  clipboardData.setData("text/plain", "東京\r\n大阪\n名古屋");
  const event = new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true });
  // Firefox は、コンストラクターに渡した文字を clipboardData に入れない
  if (!event.clipboardData?.getData("text"))
    Object.defineProperty(event, "clipboardData", { value: clipboardData });
  field.element().dispatchEvent(event);
  await expect.poll(value).toBe("経費|東京|大阪|名古屋");
});

test("空の欄の Backspace とボタンで外し、入力欄にフォーカスを残す。押し続けたときは外さない", async () => {
  mount(Controlled);
  await field.fill("a");
  await userEvent.keyboard("{Enter}");
  await expect.poll(value).toBe("経費|a");
  field
    .element()
    .dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", repeat: true, bubbles: true }));
  expect(value()).toBe("経費|a");
  await userEvent.keyboard("{Backspace}");
  await expect.poll(value).toBe("経費");
  await page.getByRole("button", { name: "「経費」を外す" }).click();
  await expect.poll(value).toBe("");
  await expect.element(field).toHaveFocus();
});

test("上限を超えた文字は残して、送信できないようにする。リセットで最初の値に戻す", async () => {
  mount(InForm);
  await expect.element(field).toHaveAccessibleDescription("補足");
  await field.fill("a");
  await userEvent.keyboard("{Enter}b{Enter}");
  await expect.element(field).toHaveValue("b");
  await expect.poll(() => field.element().validationMessage).toBe("追加できるのは 2 件までです。");
  await field.fill("");
  await userEvent.keyboard("{Enter}");
  await expect.poll(sent).toBe("tag=経費&tag=a");
  await page.getByRole("button", { name: "リセット" }).click();
  await expect.element(page.getByText("a", { exact: true })).not.toBeInTheDocument();
  await page.getByRole("button", { name: "送信" }).click();
  // WebKit では、リセットした <output> に前の文字が残る
  await expect.poll(sent).toMatch(/tag=経費$/);
});

test("タグがない間だけ、必須とプレースホルダーを付ける。無効と読み取り専用では外せない", async () => {
  mount(States);
  const named = (name) => page.getByRole("textbox", { name });
  await expect.element(named("未入力")).toBeRequired();
  await expect.element(named("未入力")).toHaveAttribute("placeholder", "例: 請求書");
  await expect.element(named("標準")).not.toHaveAttribute("placeholder");
  expect(page.getByRole("button").elements()).toHaveLength(2);
});
