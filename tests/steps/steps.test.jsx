// Steps のスクロールと、段階を押しての移動
import "@design-css/styles/steps.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Long, Pressable, Refused } from "./scenes";

// 完了した段階の名前には「完了」が付く
const trigger = (name) => page.getByRole("button", { name, exact: false });
const content = () => page.getByRole("group").element().textContent;

test("長い画面の下端で進むと、段階の一覧が見える位置までスクロールする", async () => {
  mount(Long);
  await page.getByRole("button", { name: "次へ" }).click();
  await expect.element(page.getByText("確認の内容")).toHaveFocus();
  const { top, bottom } = page.getByRole("list").element().getBoundingClientRect();
  expect(top).toBeGreaterThanOrEqual(0);
  expect(bottom).toBeLessThanOrEqual(innerHeight);
});

test("段階を押して移動でき、取り消しと、使う側が断った場合は移動しない", async () => {
  mount(Pressable);
  const log = () => page.getByRole("status").element().textContent;
  (await trigger("内容確認").findElement()).focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(log).toBe("1");
  expect(content()).toBe("次の中身");
  await expect.element(trigger("内容確認")).toHaveFocus();
  await expect.element(trigger("完了").last()).toBeDisabled();

  await trigger("ファイル選択").click({ modifiers: ["Alt"] });
  expect(content()).toBe("次の中身");
  await trigger("ファイル選択").click();
  await expect.poll(log).toBe("10");
  expect(content()).toBe("最初の中身");

  document.body.replaceChildren();
  mount(Refused);
  (await trigger("内容確認").findElement()).focus();
  // c7de97f: Enter を押し続けると、押している間ずっと実行されていた。1 回だけ知らせる
  await userEvent.keyboard("{Enter>6/}");
  await expect.poll(log).toBe("1");
  expect(content()).toBe("最初の中身");
});
