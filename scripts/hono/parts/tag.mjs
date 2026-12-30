// Tag の操作。React 版の check:list のうち、Tag に関わる項目
import { settle } from "../../lib/check.mjs";
import { button, focused, hold } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon }) {
  await group("Tag を外したあとのフォーカス", "Behavior", async (page) => {
    const names = () =>
      page
        .getByRole("group", { name: "条件", exact: true })
        .locator('[data-part="root"]')
        .allInnerTexts();
    await button(page, "条件「承認待ち」を外す").focus();
    await page.keyboard.press("Enter");
    await soon("次の Tag に移る", async () => [await names(), await focused(page)], [
      ["下書き", "差し戻し"],
      "条件「差し戻し」を外す",
    ]);
    await page.keyboard.press("Enter");
    await soon("次がなければ前の Tag に移る", async () => [await names(), await focused(page)], [
      ["下書き"],
      "条件「下書き」を外す",
    ]);
    await page.keyboard.press("Space");
    await soon(
      "1 つもなければ、指定した要素に移る",
      async () => [await names(), await focused(page)],
      [[], "条件を元に戻す"],
    );
    equal("渡した onClickCapture も呼ぶ", await page.getByTestId("条件").innerText(), "3");
    await page.keyboard.press("Enter");
    await soon("元に戻す", names, ["下書き", "承認待ち", "差し戻し"]);
    await button(page, "条件「下書き」を外す").focus();
    await hold(page);
    equal(
      "Enter を押し続けても、1 つだけ外す",
      [await names(), await focused(page)],
      [["承認待ち", "差し戻し"], "条件「承認待ち」を外す"],
    );
    await button(page, "条件「承認待ち」を外す").click();
    // Safari は、クリックしたボタンではなく、外側の Group にフォーカスを置く。そこから動かさない
    await soon(
      "クリックで外したあと",
      () => focused(page),
      engine === "webkit" ? "条件" : "条件「差し戻し」を外す",
    );
  });

  await group("Tag がすぐに消えないとき", "Behavior", async (page) => {
    const name = "返事を待つ条件";
    const remove = (tag) => button(page, `${name}「${tag}」を外す`);
    const reply = () => page.evaluate(() => dispatchEvent(new Event("reply")));
    await remove("下書き").press("Enter");
    await settle(page);
    equal("消えるまでは、押したボタンに残る", await focused(page), `${name}「下書き」を外す`);
    await reply();
    await soon("消えてから、次の Tag に移る", () => focused(page), `${name}「承認待ち」を外す`);
    await remove("承認待ち").press("Enter");
    await button(page, "後ろのボタン").focus();
    await reply();
    await remove("承認待ち").waitFor({ state: "detached" });
    equal("ほかに移したフォーカスは動かさない", await focused(page), "後ろのボタン");
  });

  await group("最後の Tag を外したとき", "Behavior", async (page) => {
    const name = "戻る先のない条件";
    for (const tag of ["下書き", "承認待ち", "差し戻し"]) {
      await button(page, `${name}「${tag}」を外す`).press("Enter");
      await button(page, `${name}「${tag}」を外す`).waitFor({ state: "detached" });
    }
    await soon("指定がなければ、Group に移る", () => focused(page), name);
    await button(page, "最後の 1 つを外す").press("Enter");
    await soon("Group ごと消えても、指定した要素に移る", () => focused(page), "絞り込み");
  });
}
