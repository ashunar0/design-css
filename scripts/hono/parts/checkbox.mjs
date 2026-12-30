// Checkbox の操作
import { settle } from "../../lib/check.mjs";
import { button, start } from "../helpers.mjs";

export default async function ({ group, equal, soon, differs }) {
  const box = (page, name) => page.getByRole("checkbox", { name, exact: true });
  const checked = (page, ...names) => Promise.all(names.map((name) => box(page, name).isChecked()));
  const text = (page, id) => page.getByTestId(id).innerText();

  await group("名前と説明", "Display", async (page) => {
    await soon("補足文は、名前に含めない", () => box(page, "補足文のある項目").count(), 1);
    await soon(
      "id を指定したラベルを、名前にする",
      () => box(page, "組み立てる書き方").getAttribute("aria-labelledby"),
      "own-label",
    );
    equal(
      "説明は、指定したものも残る",
      await box(page, "組み立てる書き方").getAttribute("aria-describedby"),
      "own-description note",
    );
    equal("一部選択の表示", await box(page, "一部選択").evaluate((e) => e.indeterminate), true);
  });

  const operate = async (page) => {
    await box(page, "任せる").click();
    await soon("任せた項目が変わる", () => checked(page, "任せる"), [false]);
    await box(page, "使う側が持つ").click();
    await soon(
      "使う側の値が変わる",
      async () => [await text(page, "agreed"), ...(await checked(page, "使う側が持つ"))],
      ["false", false],
    );
    await page.getByText("使う側が持つ").click();
    await soon(
      "ラベルを押しても変わる",
      async () => [await text(page, "agreed"), ...(await checked(page, "使う側が持つ"))],
      ["true", true],
    );
    await box(page, "オンのまま断る").click();
    await box(page, "オフのまま断る").click();
    await soon(
      "断ると、変更を受け取り、表示は元に戻る",
      async () => [
        await text(page, "calls"),
        ...(await checked(page, "オンのまま断る", "オフのまま断る")),
      ],
      ["1", true, false],
    );
    await box(page, "オンのまま断る").press("Space");
    await soon(
      "断ったあとも、次の変更を受け取る",
      async () => [await text(page, "calls"), ...(await checked(page, "オンのまま断る"))],
      ["2", true],
    );
  };
  await group("変更", "Form", operate);

  await group("読み取り専用", "Form", async (page) => {
    await box(page, "読み取り専用").click();
    await box(page, "読み取り専用").press("Space");
    await settle(page);
    equal("変わらない", await checked(page, "読み取り専用"), [false]);
    await button(page, "変更できるようにする").click();
    await soon(
      "読み取り専用をやめる",
      () => box(page, "読み取り専用").getAttribute("aria-readonly"),
      null,
    );
    await box(page, "読み取り専用").click();
    await soon("1 回目の操作で変わる", () => checked(page, "読み取り専用"), [true]);
  });

  await group("送信とリセット", "Form", async (page) => {
    await button(page, "送信").click();
    await settle(page);
    equal("必須の項目がオフなら、送信しない", await text(page, "sent"), "");
    await box(page, "必須").click();
    await box(page, "任せる").click();
    await button(page, "送信").click();
    await soon(
      "オンの項目を送信する",
      () => text(page, "sent"),
      "agreed=on&refused=on&required=on",
    );
    await box(page, "使う側が持つ").click();
    await soon("使う側の値をオフにする", () => text(page, "agreed"), "false");
    await button(page, "取り消すリセット").click();
    await settle(page);
    equal(
      "取り消したリセットでは変わらない",
      await checked(page, "任せる", "使う側が持つ", "必須"),
      [false, false, true],
    );
    await button(page, "リセット").click();
    await soon(
      "リセットすると、任せた項目は最初の状態に、使う側が持つ項目は今の値になる",
      () => checked(page, "任せる", "使う側が持つ", "必須"),
      [true, false, false],
    );
    equal("使う側の値は変わらない", await text(page, "agreed"), "false");
    await box(page, "使う側が持つ").click();
    await soon(
      "リセットのあとも、1 回目の操作で変わる",
      async () => [await text(page, "agreed"), ...(await checked(page, "使う側が持つ"))],
      ["true", true],
    );
  });

  await group("親の signal", "SelectAll", async (page) => {
    const all = box(page, "すべて選択");
    const state = () => all.evaluate((e) => [e.checked, e.indeterminate]);
    await soon("一部選択から始まる", state, [false, true]);
    await box(page, "見積書").click();
    await soon(
      "一部選択のまま、項目が増える",
      async () => [await text(page, "selected"), ...(await state())],
      ["請求書,見積書", false, true],
    );
    await all.click();
    await soon(
      "すべて選択する",
      async () => [...(await state()), ...(await checked(page, "見積書", "請求書", "領収書"))],
      [true, false, true, true, true],
    );
    await box(page, "領収書").click();
    await soon("1 つ外すと、一部選択に戻る", state, [false, true]);
    await all.click();
    await soon("もう一度すべて選択する", state, [true, false]);
    await all.click();
    await soon("すべて外す", async () => [...(await state()), await text(page, "selected")], [
      false,
      false,
      "",
    ]);
  });

  await group(
    "サーバーで描いたあと",
    "Form",
    async (page) => {
      await box(page, "必須").click();
      equal("動き始める前も変わる", await checked(page, "必須"), [true]);
      await start(page);
      await differs("動き始める前の操作", () => checked(page, "必須"), {
        react: [true],
        hono: [false],
      });
      await operate(page);
    },
    { server: true },
  );

  await group("form の action", "Action", async (page) => {
    await box(page, "任せる").click();
    await box(page, "使う側が持つ").click();
    await button(page, "送信").click();
    await soon("送信が終わる", () => text(page, "count"), "1");
    await settle(page);
    await differs("送信が終わったあとの、任せた項目", () => checked(page, "任せる"), {
      react: [false],
      hono: [true],
    });
    equal("使う側が持つ項目は、今の値のまま", await checked(page, "使う側が持つ"), [true]);
  });
}
