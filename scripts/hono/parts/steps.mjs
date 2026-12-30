// Steps の操作。React 版の check:progress のうち、Steps に関わる項目
import { button, hold, isFocused, start } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  const names = ["ファイル選択", "内容確認", "取り込み完了"];
  /** 表示中の中身と、そのうちフォーカスのあるもの */
  const contents = async (page) => {
    const shown = [];
    const focused = [];
    for (const name of names) {
      const content = page.getByRole("group", { name, exact: true });
      if (!(await content.count())) continue;
      shown.push(name);
      if (await isFocused(content)) focused.push(name);
    }
    return [shown, focused];
  };
  const states = (page) =>
    page
      .getByRole("listitem")
      .evaluateAll((all) =>
        all.map((e) => [
          e.hasAttribute("data-complete"),
          e.querySelector('[aria-current="step"]') !== null,
        ]),
      );

  const operate = async (page) => {
    equal("最初は、フォーカスを移さない", await contents(page), [["ファイル選択"], []]);
    await button(page, "次へ").focus();
    await page.keyboard.press("Enter");
    await soon("押したボタンが隠れると、新しい中身に移す", () => contents(page), [
      ["内容確認"],
      ["内容確認"],
    ]);
    equal("段階の状態", await states(page), [
      [true, false],
      [false, true],
      [false, false],
    ]);
    await button(page, "取り込む").focus();
    await page.keyboard.press("Enter");
    await soon("押したボタンがなくなっても、新しい中身に移す", () => contents(page), [
      ["取り込み完了"],
      ["取り込み完了"],
    ]);
    equal("すべて完了", await states(page), [
      [true, false],
      [true, false],
      [true, false],
    ]);
    await button(page, "続けて取り込む").click();
    await soon("最初の段階に戻る", () => contents(page), [["ファイル選択"], ["ファイル選択"]]);
  };
  await group("段階ごとの中身", "Flow", operate);
  await group("signal の段階", "Signal", operate);
  await group(
    "サーバーで描いたあと",
    "Flow",
    async (page) => {
      await start(page);
      await operate(page);
    },
    { server: true },
  );

  await group("長い画面の下端で押したとき", "Flow", async (page) => {
    await page
      .locator('[data-part="content"]')
      .evaluateAll((all) => all.forEach((e) => (e.style.minHeight = "2000px")));
    await button(page, "次へ").evaluate((e) => (e.parentElement.style.marginTop = "1800px"));
    await button(page, "次へ").focus();
    await page.keyboard.press("Enter");
    await soon(
      "段階の一覧が見える",
      () =>
        page.getByRole("list").evaluate((e) => {
          const { top, bottom } = e.getBoundingClientRect();
          return top >= 0 && bottom <= innerHeight;
        }),
      true,
    );
  });

  await group("押して移動", "Free", async (page) => {
    const log = () => page.getByTestId("log").innerText();
    const own = page.getByTestId("own");
    const trigger = (name) => own.getByRole("button", { name });
    const content = () =>
      own
        .locator('[data-part="content"]:not([hidden])')
        .evaluateAll((all) => all.map((e) => (e.querySelector("input") ? "入力欄" : e.innerText)));
    await trigger("内容確認").focus();
    await hold(page);
    await soon(
      "押し続けても、1 回だけ移動する",
      async () => [await log(), await content(), await isFocused(trigger("内容確認"))],
      ["任せる 1", ["確認の内容"], true],
    );
    equal("無効な段階は押せない", await trigger("完了").last().isDisabled(), true);
    await trigger("ファイル選択").click({ modifiers: ["Alt"] });
    equal(
      "使う側が取り消すと、移動しない",
      [await log(), await content()],
      ["任せる 1", ["確認の内容"]],
    );
    await trigger("ファイル選択").click();
    await soon("前の段階に戻る", async () => [await log(), await content()], [
      "任せる 1,任せる 0",
      ["入力欄"],
    ]);
    await own.getByLabel("中の入力欄").focus();
    await soon(
      "中の要素のフォーカスを、onFocus で受け取る",
      () => page.getByTestId("focus").innerText(),
      "入った",
    );
    await own.getByLabel("中の入力欄").blur();
    await soon("onBlur も受け取る", () => page.getByTestId("focus").innerText(), "出た");
    const refused = page.getByTestId("refused");
    await refused.getByRole("button", { name: "内容確認" }).click();
    await soon(
      "断ると、段階は変わらない",
      async () => [
        await log(),
        await refused.locator('[data-part="content"]:not([hidden])').allInnerTexts(),
        await refused.locator('[aria-current="step"]').innerText(),
      ],
      [
        "任せる 1,任せる 0,断る 1",
        ["最初の中身"],
        await refused.getByRole("button").first().innerText(),
      ],
    );
  });
}
