// RadioGroup の操作
import { settle } from "../../lib/check.mjs";
import { button, isFocused, start } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  const root = (page, name) => page.getByRole("radiogroup", { name, exact: true });
  const item = (page, name, label) =>
    root(page, name).getByRole("radio", { name: label, exact: true });
  const selected = (page, name) =>
    root(page, name)
      .locator(":checked")
      .evaluateAll((all) => all.map((e) => e.value));
  const text = (page, id) => page.getByTestId(id).innerText();

  await group("名前と説明", "Display", async (page) => {
    await soon("グループの名前", () => root(page, "短い書き方").count(), 1);
    await soon(
      "補足文は、項目の名前に含めない",
      () => item(page, "短い書き方", "クレジットカード").count(),
      1,
    );
    await soon("Field のラベルが、グループの名前になる", () => root(page, "支払い方法").count(), 1);
    await item(page, "name を省略", "銀行振込").click();
    await item(page, "name を省略", "クレジットカード").click();
    equal("name を省略しても、1 つだけ選択できる", await selected(page, "name を省略"), ["card"]);
  });

  const operate = async (page) => {
    await item(page, "任せる", "月払い").click();
    equal("任せた項目が変わる", await selected(page, "任せる"), ["monthly"]);
    // Safari は、クリックしてもフォーカスを移さない
    await item(page, "任せる", "月払い").focus();
    await page.keyboard.press("ArrowDown");
    await soon("↓ で次を選択する", () => selected(page, "任せる"), ["yearly"]);
    await item(page, "親の signal", "年払い").click();
    await soon(
      "親の値が変わる",
      async () => [await text(page, "plan"), await selected(page, "親の signal")],
      ["yearly", ["yearly"]],
    );
    await item(page, "親の signal", "年払い").focus();
    await page.keyboard.press("ArrowDown");
    await soon(
      "↓ でも親の値が変わり、フォーカスが残る",
      async () => [await text(page, "plan"), await isFocused(item(page, "親の signal", "無料"))],
      ["free", true],
    );
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await soon(
      "続けて戻れる",
      async () => [await text(page, "plan"), await selected(page, "親の signal")],
      ["monthly", ["monthly"]],
    );
    await button(page, "選択を解除").click();
    await soon(
      "null で、選択を解除する",
      async () => [await text(page, "plan"), await selected(page, "親の signal")],
      ["null", []],
    );
    await item(page, "親の signal", "月払い").click();
    await soon(
      "解除したあとも選択できる",
      async () => [await text(page, "plan"), await selected(page, "親の signal")],
      ["monthly", ["monthly"]],
    );

    for (const [count, label] of [
      ["1", "月払い"],
      ["2", "月払い"],
      ["3", "無料"],
    ]) {
      await item(page, "断る", label).click();
      await soon(
        `断ると、元の選択に戻る（${count} 回目）`,
        async () => [await text(page, "calls"), await selected(page, "断る")],
        [count, ["yearly"]],
      );
    }
    await item(page, "未選択のまま断る", "無料").click();
    await settle(page);
    equal("未選択のまま断ると、未選択に戻る", await selected(page, "未選択のまま断る"), []);

    await item(page, "読み取り専用", "無料").click();
    await item(page, "読み取り専用", "月払い").focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    equal("読み取り専用は変わらない", await selected(page, "読み取り専用"), ["monthly"]);
    await button(page, "変更できるようにする").click();
    await soon(
      "読み取り専用をやめる",
      () => root(page, "読み取り専用").getAttribute("aria-readonly"),
      null,
    );
    await item(page, "読み取り専用", "無料").click();
    await soon("1 回目の操作で変わる", () => selected(page, "読み取り専用"), ["free"]);

    await item(page, "必須", "無料").click();
    await button(page, "送信").click();
    await soon(
      "選択した値を送信する",
      () => text(page, "sent"),
      "own=yearly&plan=monthly&refused=yearly&locked=free&required=free",
    );
    await item(page, "任せる", "無料").click();
    await item(page, "親の signal", "無料").click();
    await soon("親の値を変える", () => text(page, "plan"), "free");
    await button(page, "リセット").click();
    await soon(
      "リセットすると、任せた項目は最初の選択に、親が持つ項目は今の値になる",
      async () => [
        await selected(page, "任せる"),
        await selected(page, "親の signal"),
        await selected(page, "必須"),
        await text(page, "plan"),
      ],
      [["yearly"], ["free"], [], "free"],
    );
  };
  await group("変更・送信・リセット", "Form", operate);
  await group("必須", "Form", async (page) => {
    await button(page, "送信").click();
    await settle(page);
    equal(
      "選択しないと送信しない",
      [await text(page, "sent"), await isFocused(item(page, "必須", "月払い"))],
      ["", true],
    );
  });
  await group(
    "サーバーで描いたあと",
    "Form",
    async (page) => {
      await start(page);
      await operate(page);
    },
    { server: true },
  );
}
