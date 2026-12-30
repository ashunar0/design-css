// 値を signal でそのまま渡したときの操作。Hono で、部品を描き直さないことも確かめる
import { button } from "../helpers.mjs";

export default async function ({ group, soon, renders }) {
  const text = (page, id) => page.getByTestId(id).innerText();

  await group("Checkbox と Switch", "Direct", async (page) => {
    const [agree, receive] = [page.getByLabel("同意する"), page.getByLabel("受け取る")];
    const both = async () => [await agree.isChecked(), await receive.isChecked()];
    await renders("Checkbox と Switch", page, async () => {
      await agree.click();
      await soon("Checkbox を押すと、同じ値の Switch も変わる", both, [true, true]);
      await receive.click();
      await soon("Switch を押すと、同じ値の Checkbox も変わる", both, [false, false]);
      await button(page, "オンにする").click();
      await soon("外から変える", both, [true, true]);
      await button(page, "リセット").click();
      await soon("リセットしても、値と同じ表示になる", both, [true, true]);
      for (const name of ["Checkbox", "Switch"])
        for (const count of [1, 2]) {
          const input = page.getByLabel(`断る ${name}`);
          await input.click();
          await soon(
            `${name} の変更を断ると、元に戻る（${count} 回目）`,
            async () => [await input.isChecked(), await text(page, "last")],
            [true, name],
          );
        }
      const mixed = () => page.getByLabel("断る Checkbox").evaluate((e) => e.indeterminate);
      await soon("押しても、一部選択のまま", mixed, true);
      await button(page, "一部選択をやめる").click();
      await soon("一部選択を外から変える", mixed, false);
    });
  });

  await group("RadioGroup", "Direct", async (page) => {
    const radios = (name) => page.getByRole("radiogroup", { name, exact: true }).getByRole("radio");
    const selected = (name) => radios(name).evaluateAll((all) => all.map((e) => e.checked));
    await renders("RadioGroup", page, async () => {
      await radios("支払い").nth(1).click();
      await soon("選択する", async () => [await selected("支払い"), await text(page, "plan")], [
        [false, true],
        "yearly",
      ]);
      // Safari は、クリックした radio にフォーカスを置かない
      await radios("支払い").nth(1).focus();
      await page.keyboard.press("ArrowUp");
      await soon(
        "矢印キーで選択する",
        async () => [await selected("支払い"), await text(page, "plan")],
        [[true, false], "monthly"],
      );
      await button(page, "年払いにする").click();
      await soon("外から変える", () => selected("支払い"), [false, true]);
      await button(page, "未選択にする").click();
      await soon("null で未選択に戻る", () => selected("支払い"), [false, false]);
      for (const count of [1, 2]) {
        await radios("断る支払い").nth(1).click();
        await soon(
          `変更を断ると、元の選択に戻る（${count} 回目）`,
          async () => [await selected("断る支払い"), await text(page, "last")],
          [[true, false], "yearly"],
        );
      }
    });
    await button(page, "支払いを増やす").click();
    await soon("items を外から増やす", () => selected("支払い"), [false, false, false]);
  });

  await group("NumberInput", "Direct", async (page) => {
    const [price, refused] = [
      page.getByLabel("単価", { exact: true }),
      page.getByLabel("断る単価"),
    ];
    const now = async () => [
      await price.inputValue(),
      await text(page, "price"),
      await price.evaluate((e) => e.validationMessage),
    ];
    await renders("NumberInput", page, async () => {
      await price.fill("12000");
      await soon("入力中は書き換えず、値は渡す", now, ["12000", "12000", ""]);
      await price.press("Enter");
      await soon("確定すると、桁区切りを付ける", now, ["12,000", "12000", ""]);
      await price.fill("12x");
      await soon("読めない文字は渡さない", now, ["12x", "12000", "数字を入力してください。"]);
      await price.blur();
      await soon("元の値に戻る", now, ["12,000", "12000", ""]);
      await price.fill("30x");
      await button(page, "2000 にする").click();
      await soon("外から変えると、入力中の文字を消す", now, ["2,000", "2000", ""]);
      await button(page, "上限を下げる").click();
      await soon("上限を外から変える", now, [
        "2,000",
        "2000",
        "1,500 以下の数字を入力してください。",
      ]);
      await button(page, "リセット").click();
      await soon("リセットすると、最初の値に戻る", now, ["1,000", "1000", ""]);
      await refused.fill("700");
      await soon(
        "断っても、入力中の文字は残る",
        async () => [await refused.inputValue(), await text(page, "last")],
        ["700", "700"],
      );
      await refused.blur();
      await soon("断ると、欄を離れたときに元の値に戻る", () => refused.inputValue(), "500");
    });
  });

  await group("PasswordInput", "Direct", async (page) => {
    const input = page.getByLabel("パスワード", { exact: true });
    const state = async () => [
      await input.getAttribute("type"),
      await page.locator('[data-scope="password-input"] button').getAttribute("aria-label"),
      await page
        .locator('[data-scope="password-input"] path')
        .evaluateAll((all) => all.map((e) => e.namespaceURI.split("/").at(-1))),
    ];
    const [hidden, shown] = [
      ["password", "パスワードを表示", ["svg"]],
      ["text", "パスワードを非表示", ["svg"]],
    ];
    await renders("PasswordInput", page, async () => {
      for (const name of ["送信", "リセット"]) {
        await button(page, "パスワードを表示").click();
        await soon("文字を表示する", state, shown);
        await button(page, name).click();
        await soon(`${name}すると隠す`, state, hidden);
      }
    });
  });
}
