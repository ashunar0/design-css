// 使う側が open を管理しても、閉じたあとのフォーカスが、渡さない場合と同じところに移ることを確かめる
import { settle, slowFrames } from "../../lib/check.mjs";
import { focused } from "../helpers.mjs";

export default async function ({ group, equal, soon, engine }) {
  // Safari の Tab は、標準ではボタンに移らない。Combobox は入力欄の間を移るので、そのままでよい
  const key = (part, name) =>
    engine === "webkit" && name.endsWith("Tab") && !part.startsWith("Combobox")
      ? `Alt+${name}`
      : name;
  const actions = {
    "開いた直後の Tab": { key: "Tab", slow: true },
    Tab: { key: "Tab" },
    "開いた直後の Shift+Tab": { key: "Shift+Tab", slow: true },
    "Shift+Tab": { key: "Shift+Tab" },
    // Safari は、標準ではボタンにも移るときに Option+Tab を使う。Firefox は、Alt を付けた Tab では移らない
    "Option+Tab": { key: "Alt+Tab" },
    "Shift+Option+Tab": { key: "Shift+Alt+Tab" },
    Esc: { key: "Escape" },
    外側のクリック: {},
  };
  // 閉じたあとに、フォーカスがあるところ。短い書き方の Combobox（ComboboxShort）は、組み立てる書き方と同じになる
  const combobox = {
    "開いた直後の Tab": "次",
    Tab: "次",
    "開いた直後の Shift+Tab": "前",
    "Shift+Tab": "前",
    "Option+Tab": "次",
    "Shift+Option+Tab": "前",
    Esc: "開く",
    外側のクリック: "外側",
  };
  const expected = {
    Combobox: combobox,
    ComboboxShort: combobox,
    Select: { Esc: "開く", 外側のクリック: "外側" },
    Menu: { Esc: "開く", 外側のクリック: "外側" },
    Popover: { "開いた直後の Tab": "次", Tab: "次", Esc: "開く", 外側のクリック: "外側" },
    Dialog: { Esc: "開く" },
  };

  for (const [part, results] of Object.entries(expected))
    for (const [action, next] of Object.entries(results)) {
      if (engine === "firefox" && action.includes("Option")) continue;
      await group(`${part}: ${action}`, part, async (page) => {
        for (const how of ["渡さない", "値で渡す", "signal で渡す", "閉じるのを断る"]) {
          const row = page.getByTestId(how);
          const trigger = row
            .locator(part.startsWith("Combobox") ? '[data-part="input"]' : "[aria-haspopup]")
            .first();
          const isOpen = () => trigger.getAttribute("aria-expanded");
          const { key: name, slow } = actions[action];
          await trigger.focus();
          if (slow) await slowFrames(page, 300);
          if (part.startsWith("Combobox")) {
            await page.keyboard.press("ControlOrMeta+a");
            await page.keyboard.insertText("すずき");
          } else await page.keyboard.press("Enter");
          await soon(`${how}: 開く`, isOpen, "true");
          if (!slow) await settle(page);
          if (name) await page.keyboard.press(key(part, name));
          else await page.getByLabel("外側").click({ force: true });
          if (slow) await slowFrames(page, 0);
          const isRefused = how === "閉じるのを断る";
          if (!isRefused) await soon(`${how}: 閉じる`, isOpen, "false");
          // Zag.js は、閉じた次のフレームでフォーカスを移すことがある
          await settle(page, slowed(slow));
          if (isRefused) equal(`${how}: 開いたまま`, await isOpen(), "true");
          if (part.startsWith("Combobox")) {
            // 文字を入力して Tab で離れると、候補を選択する。ほかの離れ方では、元の名前に戻る。Esc で閉じるのを断ると、入力の途中のまま
            const left = name === "Tab" || name === "Alt+Tab" ? "鈴木" : "佐藤";
            await soon(
              `${how}: 入力欄の文字`,
              () => trigger.inputValue(),
              isRefused && name === "Escape" ? "すずき" : left,
            );
          }
          if (!isRefused || part.startsWith("Combobox"))
            equal(`${how}: 「${next}」にフォーカスがある`, await focused(page), next);
        }
      });
    }

  await group("Combobox: 欄の中のボタンへの Tab", "Combobox", async (page) => {
    await slowFrames(page, 300);
    for (const how of ["渡さない", "値で渡す", "signal で渡す", "閉じるのを断る"]) {
      const row = page.getByTestId(how);
      const input = row.locator('[data-part="input"]');
      await row.getByRole("button", { name: "選択を解除" }).evaluate((e) => (e.tabIndex = 0));
      await input.focus();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.insertText("すずき");
      await soon(`${how}: 開く`, () => input.getAttribute("aria-expanded"), "true");
      await page.keyboard.press("Tab");
      await settle(page, slowed(true));
      equal(
        `${how}: 閉じずに、ボタンに移る`,
        [await input.getAttribute("aria-expanded"), await focused(page)],
        ["true", "選択を解除"],
      );
    }
  });

  // Zag.js は、開いた次のフレームで位置を計算する。それまでは画面の外に置き、計算が終わったら欄のそばに出す
  for (const part of ["Combobox", "Select", "Menu", "DatePicker"]) {
    const place = (page) => page.getByTestId("場所");
    const trigger = (page) =>
      place(page)
        .locator(
          part === "Combobox"
            ? '[data-part="input"]'
            : part === "DatePicker"
              ? '[data-part="trigger"]'
              : "[aria-haspopup]",
        )
        .first();
    const isOpen = (page) => trigger(page).getAttribute("aria-expanded");
    /** 一覧が、欄のすぐ下かすぐ上にある */
    const isNear = async (page) => {
      const list = await page
        .locator(
          `[data-scope="${part === "DatePicker" ? "date-picker" : part.toLowerCase()}"][data-part="positioner"]`,
        )
        .boundingBox();
      const field = await (
        part === "DatePicker" ? place(page).locator('[data-part="control"]') : trigger(page)
      ).boundingBox();
      if (!list || !field) return false;
      return (
        Math.min(
          Math.abs(list.y - field.y - field.height),
          Math.abs(field.y - list.y - list.height),
        ) < 24 &&
        list.x < field.x + field.width &&
        field.x < list.x + list.width
      );
    };
    const near = (title, page) =>
      soon(title, async () => [await isOpen(page), await isNear(page)], ["true", true]);
    const openByKey = async (page) => {
      await trigger(page).focus();
      await page.keyboard.press(part === "Combobox" ? "ArrowDown" : "Enter");
    };
    const close = async (page) => {
      await settle(page);
      await page.keyboard.press("Escape");
      await soon("閉じる", () => isOpen(page), "false");
      await settle(page);
    };

    await group(`${part} の位置: 開き直す`, `Place${part}`, async (page) => {
      await page.evaluate(() => {
        window.first = [];
        const show = HTMLElement.prototype.showPopover;
        HTMLElement.prototype.showPopover = function (...args) {
          show.apply(this, args);
          window.first.push(this.getBoundingClientRect().bottom <= 0);
        };
      });
      await openByKey(page);
      await near("最初に開く", page);
      await close(page);
      await openByKey(page);
      await near("同じ場所で開き直す", page);
      await close(page);
      await page.evaluate(() => (document.body.style.padding = "150px 0 0 200px"));
      await openByKey(page);
      await near("動かしてから開き直す", page);
      await close(page);
      await slowFrames(page, 300);
      await openByKey(page);
      await near("フレームが遅いときに開き直す", page);
      equal("計算が終わるまで、画面の外に置く", await page.evaluate(() => window.first), [
        true,
        true,
        true,
        true,
      ]);
    });
    if (part !== "DatePicker") {
      await group(`${part} の位置: defaultOpen`, `Place${part}DefaultOpen`, (page) =>
        near("最初から開いている", page),
      );
      await group(`${part} の位置: open`, `Place${part}Open`, async (page) => {
        await near("最初から開いている", page);
        for (const ms of [0, 300]) {
          await slowFrames(page, ms);
          await page
            .getByRole("button", { name: "閉じてすぐ開く", includeHidden: true })
            .evaluate((e) => e.click());
          await settle(page, slowed(ms));
          await near(`フレームの遅れ ${ms}ms: 閉じてすぐ開く`, page);
        }
      });
    }
    for (const outer of ["Dialog", "Popover"])
      await group(`${part} の位置: ${outer} の中`, `Place${part}In${outer}`, async (page) => {
        await settle(page);
        for (const title of ["開く", "開き直す"]) {
          await openByKey(page);
          await near(title, page);
          await close(page);
        }
      });
  }
}

/** フレームを遅らせている間に予約した処理が、終わるまでの長さ */
const slowed = (isSlow) => (isSlow ? 700 : 120);
