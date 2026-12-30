// Switch の操作
import { settle } from "../../lib/check.mjs";
import { button, start } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  const control = (page, name) => page.getByRole("switch", { name, exact: true });
  const checked = (page, ...names) =>
    Promise.all(names.map((name) => control(page, name).isChecked()));
  const text = (page, id) => page.getByTestId(id).innerText();

  await group("名前と説明", "Display", async (page) => {
    await soon("補足文は、名前に含めない", () => control(page, "補足文のある項目").count(), 1);
    await soon(
      "id を指定したラベルを、名前にする",
      () => control(page, "組み立てる書き方").getAttribute("aria-labelledby"),
      "own-label",
    );
  });

  const operate = async (page) => {
    await control(page, "任せる").click();
    await soon("任せた項目が変わる", () => checked(page, "任せる"), [false]);
    await control(page, "親の signal").press("Space");
    await soon(
      "親の値が変わる",
      async () => [await text(page, "notify"), ...(await checked(page, "親の signal"))],
      ["false", false],
    );
    await page.getByText("親の signal").click();
    await soon(
      "ラベルを押しても変わる",
      async () => [await text(page, "notify"), ...(await checked(page, "親の signal"))],
      ["true", true],
    );
    for (const count of ["1", "2"]) {
      await control(page, "断る").click();
      await soon(
        `断ると、表示は元に戻る（${count} 回目）`,
        async () => [await text(page, "calls"), ...(await checked(page, "断る"))],
        [count, false],
      );
    }
    await control(page, "読み取り専用").click();
    await settle(page);
    equal("読み取り専用は変わらない", await checked(page, "読み取り専用"), [false]);
    await button(page, "変更できるようにする").click();
    await soon(
      "読み取り専用をやめる",
      () => control(page, "読み取り専用").getAttribute("aria-readonly"),
      null,
    );
    await control(page, "読み取り専用").click();
    await soon("1 回目の操作で変わる", () => checked(page, "読み取り専用"), [true]);
    await button(page, "送信").click();
    await soon("オンの項目を送信する", () => text(page, "sent"), "notify=on&locked=on");
    await control(page, "親の signal").click();
    await soon("親の値をオフにする", () => text(page, "notify"), "false");
    await button(page, "リセット").click();
    await soon(
      "リセットすると、任せた項目は最初の状態に、親が持つ項目は今の値になる",
      () => checked(page, "任せる", "親の signal", "読み取り専用"),
      [true, false, false],
    );
  };
  await group("変更・送信・リセット", "Settings", operate);
  await group(
    "サーバーで描いたあと",
    "Settings",
    async (page) => {
      await start(page);
      await operate(page);
    },
    { server: true },
  );
}
