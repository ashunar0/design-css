// Table の操作。React 版の check:table のうち、位置とフォーカスに関わる項目と、並べ替え・選択
import { settle } from "../../lib/check.mjs";
import { button, focused, hold } from "../helpers.mjs";

export default async function ({ engine, group, equal, soon, renders }) {
  const tab = engine === "webkit" ? "Alt+Tab" : "Tab";
  const rootOf = (page, name) => page.getByRole("table", { name, exact: true }).locator("..");
  /** 行ごとの、固定したセルの左端の位置 */
  const pins = (root) =>
    root.evaluate((e) => {
      const left = e.getBoundingClientRect().left + e.clientLeft;
      return [...e.querySelectorAll("tr")].map((row) =>
        [...row.cells]
          .filter((cell) => getComputedStyle(cell).position === "sticky")
          .map((cell) => Math.round(cell.getBoundingClientRect().left - left)),
      );
    });
  const counts = async (root) => (await pins(root)).map((row) => row.length);
  const left = (root) => root.evaluate((e) => Math.round(e.scrollLeft));
  /** 測って入れた値 */
  const measured = (root) =>
    root.evaluate((e) =>
      ["--ui-table-pin-1", "--ui-table-pin-2", "--ui-table-viewport-width"].map((name) =>
        e.style.getPropertyValue(name),
      ),
    );

  await group("並べ替えと選択", "Behavior", async (page) => {
    const table = page.getByRole("table", { name: "並べ替えと選択" });
    const order = () => table.locator("tbody th").allInnerTexts();
    const sorts = () =>
      table.locator("thead th").evaluateAll((all) => all.map((e) => e.getAttribute("aria-sort")));
    const selected = () => table.locator("tbody tr[data-selected] th").allInnerTexts();
    equal(
      "最初は、期限の早い順",
      [await order(), await sorts()],
      [
        ["INV-0126", "INV-0127", "INV-0125", "INV-0128"],
        [null, null, "ascending", null],
      ],
    );
    await button(page, "支払期限").click();
    await soon("同じ見出しを押すと、逆の順になる", async () => [await order(), await sorts()], [
      ["INV-0128", "INV-0125", "INV-0127", "INV-0126"],
      [null, null, "descending", null],
    ]);
    await button(page, "金額").click();
    await soon(
      "別の見出しを押すと、その列で並べ替える",
      async () => [await order(), await sorts()],
      [
        ["INV-0125", "INV-0127", "INV-0126", "INV-0128"],
        [null, null, null, "ascending"],
      ],
    );
    equal("並べ替えても、選択した行は変わらない", await selected(), ["INV-0127"]);
    await table.getByLabel("INV-0126 を選択").click();
    await soon("選択した行に印が付く", selected, ["INV-0127", "INV-0126"]);
    await table.getByLabel("INV-0127 を選択").click();
    await soon("選択を外すと、印が消える", selected, ["INV-0126"]);
    equal(
      "入力欄の状態も合っている",
      await table.locator("tbody input").evaluateAll((all) => all.map((e) => e.checked)),
      [false, false, true, false],
    );
    await button(page, "請求書番号").focus();
    await hold(page);
    await soon(
      "見出しで Enter を押し続けても、1 回だけ並べ替える",
      async () => [await order(), (await sorts())[1], await focused(page)],
      [["INV-0125", "INV-0126", "INV-0127", "INV-0128"], "ascending", "請求書番号"],
    );
  });

  await group("はみ出したときのスクロール", "Behavior", async (page) => {
    const [fits, overflows] = [rootOf(page, "並べ替えと選択"), rootOf(page, "列の固定")];
    const state = (root) =>
      root.evaluate((e) => [
        e.getAttribute("tabindex"),
        e.getAttribute("role"),
        e.getAttribute("aria-label"),
      ]);
    await soon(
      "はみ出した表だけ、キーボードでフォーカスできる",
      async () => [await state(fits), await state(overflows)],
      [
        [null, null, null],
        ["0", "group", "列の固定"],
      ],
    );
    await overflows.evaluate((e) => e.scrollTo(60, 0));
    await soon(
      "スクロールすると、境目を表示する",
      () =>
        overflows.evaluate((e) => [
          "scrolled" in e.dataset,
          getComputedStyle(e.querySelector("tbody tr").cells[1], "::after").borderRightStyle,
        ]),
      [true, "solid"],
    );
    await overflows.evaluate((e) => e.scrollTo(0, 0));
    await soon(
      "左端に戻すと、境目を消す",
      () => overflows.evaluate((e) => "scrolled" in e.dataset),
      false,
    );
    await page.getByTestId("frame").evaluate((e) => {
      e.style.width = "70rem";
    });
    await soon("収まる幅になると、フォーカスできなくなる", () => state(overflows), [
      null,
      null,
      null,
    ]);
  });

  await group("列の固定", "Behavior", async (page) => {
    const root = rootOf(page, "列の固定");
    await soon(
      "固定する列の数（合計の行は、2 列にまたがる 1 つのセル）",
      () => counts(root),
      [2, 2, 2, 2, 2, 1],
    );
    await soon("2 列目の位置を測る", async () => (await measured(root)).includes(""), false);
    const [before, values] = [await pins(root), await measured(root)];
    await root.evaluate((e) => e.scrollTo(100, 0));
    await soon(
      "スクロールの状態が変わる",
      () => root.evaluate((e) => "scrolled" in e.dataset),
      true,
    );
    await settle(page, 200);
    equal(
      "描き直しても、横に動かず、測った値も残る",
      [await left(root), await pins(root), await measured(root)],
      [100, before, values],
    );
    await page.getByLabel("INV-0126 を固定した列で選択").click();
    await soon(
      "固定した列の中で選択できる",
      () => root.locator("tbody tr[data-selected] th").allInnerTexts(),
      ["INV-0127", "INV-0126"],
    );
    await settle(page, 200);
    equal(
      "行を選択しても、位置が変わらない",
      [await left(root), await pins(root), await measured(root)],
      [100, before, values],
    );
    await root.evaluate((e) => {
      for (const row of e.querySelectorAll("tbody tr")) row.cells[0].style.paddingRight = "42px";
    });
    const firstWidth = await root.evaluate((e) =>
      Math.floor(e.querySelector("thead th").getBoundingClientRect().width),
    );
    equal("1 列目が広くなる", firstWidth > before[1][1], true);
    await soon(
      "列の幅が変わると、2 列目の位置も変わる",
      async () => (await measured(root))[1],
      `${firstWidth}px`,
    );
    const moved = (await pins(root))[1][1];
    await button(page, "高さを制限").click();
    await soon(
      "高さを制限しても、測った位置が残り、見出しを固定する",
      async () => [
        (await pins(root))[1][1],
        await root.evaluate((e) => [
          "stickyHeader" in e.dataset,
          e.clientHeight < e.scrollHeight,
          getComputedStyle(e.querySelector("thead")).position,
        ]),
      ],
      [moved, [true, true, "sticky"]],
    );
    await button(page, "1 列だけ固定").click();
    await soon("固定する数を減らす", () => counts(root), [1, 1, 1, 1, 1, 0]);
    await button(page, "3 列を固定").click();
    await soon("固定した列が半分を超えると、固定しない", async () => (await pins(root)).flat(), []);
    // 右の列に余白を足す。足さないと、広げた分だけ固定した列も広がる
    await page.getByTestId("frame").evaluate((e) => {
      e.style.width = "54rem";
      e.querySelector("thead tr").cells[6].style.paddingRight = "30rem";
    });
    await soon("半分以下になると固定する", async () => (await counts(root))[1], 3);
  });

  await group("固定した列とフォーカス", "Behavior", async (page) => {
    const root = rootOf(page, "列の固定");
    await soon("測り終わる", async () => (await measured(root)).includes(""), false);
    /** フォーカスのある部品が、固定した列の下に隠れていないか */
    const visible = () =>
      root.evaluate((e) => {
        const pinned = e.querySelector("tbody tr").cells[1].getBoundingClientRect().right;
        return document.activeElement.getBoundingClientRect().left >= pinned - 1;
      });
    const cell = root.getByRole("button", { name: "INV-0128 を編集" });
    // 金額のセルに、固定した列の下に隠れる位置のボタンを置く
    await root.evaluate((e) => {
      const target = e.querySelector("tbody tr").cells[2];
      target.innerHTML = '<button type="button">取引先を表示</button>';
      e.scrollTo(10_000, 0);
    });
    await cell.focus();
    await page.keyboard.press(`Shift+${tab}`);
    await soon(
      "キーボードで移ると、見える位置までスクロールする",
      async () => [await focused(page), await visible()],
      ["取引先を表示", true],
    );
    await root.evaluate((e) => e.scrollTo(100, 0));
    await page.getByLabel("INV-0126 を固定した列で選択").focus();
    await settle(page, 200);
    equal("固定した列の中に移っても、表は動かない", await left(root), 100);
  });

  await group("signal をそのまま渡す", "Direct", async (page) => {
    const root = page.locator('[data-scope="table"][data-part="root"]');
    const head = page.getByRole("columnheader", { name: "番号" });
    const selected = () =>
      page.getByTestId("selectable").evaluate((e) => e.hasAttribute("data-selected"));
    const press = (name) => page.getByRole("button", { name, exact: true }).click();
    await soon(
      "はみ出しているので、フォーカスできる",
      async () => [
        await root.getAttribute("tabindex"),
        await root.getAttribute("role"),
        await root.getAttribute("aria-label"),
      ],
      ["0", "group", "請求書"],
    );
    await renders("行を選択する", page, async () => {
      await press("選択");
      await soon("行を選択する", selected, true);
      await press("選択を解除");
      await soon("行の選択を解除する", selected, false);
    });
    await renders("並べ替える", page, async () => {
      equal("最初の向き", await head.getAttribute("aria-sort"), "ascending");
      await press("番号");
      await soon(
        "見出しを押すと、向きが変わる",
        () => head.getAttribute("aria-sort"),
        "descending",
      );
      await press("並べ替えを解除");
      await soon("向きをなくす", () => head.getAttribute("aria-sort"), null);
    });
    await renders("横にスクロールする", page, async () => {
      await root.evaluate((e) => e.scrollTo(100, 0));
      await soon(
        "スクロールすると、固定した列に影を付ける",
        () => root.evaluate((e) => e.hasAttribute("data-scrolled")),
        true,
      );
    });
  });
}
