// PasswordInput の操作。React 版の check:parts のうち、PasswordInput に関わる項目
import { settle } from "../../lib/check.mjs";
import { button, hold, isFocused } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon }) {
  // Mac の Safari は、標準では Tab でボタンに移動しない。Playwright の WebKit も同じ
  const tab = engine === "webkit" ? "Alt+Tab" : "Tab";

  await group("PasswordInput の表示の切り替え", "Login", async (page) => {
    const form = page.locator("form").first();
    const input = form.locator("input");
    const toggle = form.locator('[data-part="trigger"]');
    const result = page.getByTestId("result");
    const state = async () => [
      await input.getAttribute("type"),
      await toggle.getAttribute("aria-label"),
    ];
    const hidden = ["password", "パスワードを表示"];
    const shown = ["text", "パスワードを非表示"];
    equal("最初は隠す", await state(), hidden);
    equal("スペルチェックをしない", await input.evaluate((e) => e.spellcheck), false);
    await input.fill("secret");
    await input.evaluate((e) => e.setSelectionRange(3, 3));
    await toggle.click();
    await soon("クリックで表示する", state, shown);
    equal(
      "入力欄のフォーカスと、入力した文字を保つ",
      [await isFocused(input), await input.inputValue()],
      [true, "secret"],
    );
    await page.keyboard.press(tab);
    equal("Tab でボタンに移る", await isFocused(toggle), true);
    await page.keyboard.press("Space");
    await soon("Space で隠す", state, hidden);
    await page.keyboard.press("Enter");
    await soon("Enter で表示する", state, shown);
    equal("切り替えでは送信しない", await result.innerText(), "");
    await hold(page);
    equal("Enter を押し続けても、1 回だけ切り替える", await state(), hidden);
    await toggle.click();
    await soon("もう一度表示する", state, shown);
    await input.press("Enter");
    await soon("送信すると隠す", async () => [...(await state()), await result.innerText()], [
      ...hidden,
      "secret",
    ]);
    await toggle.click();
    await soon("送信したあとも表示できる", state, shown);
    await button(page, "リセット").click();
    await soon(
      "リセットすると、隠して空にする",
      async () => [...(await state()), await input.inputValue()],
      [...hidden, ""],
    );
    await button(page, "入力欄に移動").click();
    await soon("ref でフォーカスを移す", () => isFocused(input), true);
  });

  // Hono では、最初の useLayoutEffect が、要素をフォームに入れる前に動くことがある
  await group("最初の操作で送信", "Login", async (page) => {
    const control = page
      .locator("label")
      .filter({ hasText: "中に置いたパスワード" })
      .locator('[data-part="control"]');
    await control.getByRole("button").click();
    await soon("表示する", () => control.locator("input").getAttribute("type"), "text");
    await button(page, "中に置いた形で送信").click();
    await soon(
      "label の中に置いても、送信すると隠す",
      () => control.locator("input").getAttribute("type"),
      "password",
    );
  });

  await group("PasswordInput の値と読み取り専用", "Login", async (page) => {
    const input = page.getByLabel("値を持つ");
    await input.click();
    await page.keyboard.type("abcd", { delay: 20 });
    await soon("値を受け取る", () => page.getByTestId("length").innerText(), "4 文字");
    await input.locator("..").getByRole("button").click();
    await settle(page);
    equal(
      "表示しても、値とフォーカスが残る",
      [await input.getAttribute("type"), await input.inputValue(), await isFocused(input)],
      ["text", "abcd", true],
    );
    const fixed = page.getByLabel("読み取り専用");
    await fixed.locator("..").getByRole("button").click();
    await soon("読み取り専用でも、表示を切り替えられる", () => fixed.getAttribute("type"), "text");
  });
}
