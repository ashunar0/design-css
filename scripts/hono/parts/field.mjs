// Field の disabled などを変えたときに、中の入力欄に反映されるか
import { button } from "../helpers.mjs";

const names = [
  "Input",
  "Textarea",
  "PasswordInput",
  "NumberInput",
  "Checkbox",
  "Switch",
  "CheckboxGroup",
  "RadioGroup",
  "Select",
];

/** Field ごとの、操作する要素の状態と説明。グループでは、role のある要素 */
const read = (page) =>
  page
    .locator(
      '[data-scope="field"][data-part="root"]:has([data-part="label"][data-optional], [data-part="required-indicator"])',
    )
    .evaluateAll((roots) =>
      roots.map((root) => {
        const control = root.querySelector(
          '[role="radiogroup"], [data-scope="checkbox"][data-part="group"] input, [role="combobox"], input, textarea',
        );
        const on = (name) =>
          control.getAttribute(`aria-${name}`) === "true" || control.matches(`:${name}`);
        const flags = {
          無効: on("disabled"),
          エラー: control.getAttribute("aria-invalid") === "true",
          必須: on("required"),
          読み取り専用:
            control.getAttribute("aria-readonly") === "true" ||
            control.matches("[readonly], [data-readonly]"),
        };
        const described = (control.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .filter(Boolean);
        return [
          Object.keys(flags)
            .filter((name) => flags[name])
            .join(" "),
          described.map((id) => document.getElementById(id)?.textContent ?? "なし").join(" "),
          // 枠と Field の印、必須の印、「任意」
          ["disabled", "invalid", "readonly"]
            .filter((name) => root.hasAttribute(`data-${name}`))
            .join(" "),
          [...root.querySelectorAll('[data-part="control"]')]
            .map((e) =>
              ["disabled", "invalid"].filter((name) => e.hasAttribute(`data-${name}`)).join(" "),
            )
            .join(),
          root.querySelector('[data-part="required-indicator"]')?.textContent ?? "",
          root.querySelector('[data-part="label"]').hasAttribute("data-optional"),
        ];
      }),
    );

const own = { NumberInput: "円", Checkbox: "説明", Switch: "説明" };
const framed = new Set(["PasswordInput", "NumberInput", "Select"]);
const parts = { 無効: "disabled", エラー: "invalid", 読み取り専用: "readonly" };

const expected = (change) =>
  names.map((name) => {
    const isGroup = name === "CheckboxGroup";
    const error = change === "エラー" ? "エラー" : "";
    const described = isGroup
      ? [error]
      : name === "NumberInput"
        ? [error, "補足", own[name]]
        : name in own
          ? [error, "補足", own[name]]
          : [error, "補足"];
    return [
      isGroup && change === "必須" ? "" : (change ?? ""),
      described.filter(Boolean).join(" "),
      parts[change] ?? "",
      framed.has(name) && change !== "読み取り専用" ? (parts[change] ?? "") : "",
      change === "必須" ? "必須" : "",
      change !== "必須",
    ];
  });

export default async function ({ group, soon, renders }) {
  for (const scene of ["Values", "Direct"])
    await group(`${scene}: Field の状態を変える`, scene, async (page) => {
      await soon(`${scene}: 最初の状態`, () => read(page), expected());
      for (const change of ["無効", "エラー", "必須", "読み取り専用"]) {
        const operate = async () => {
          await button(page, `${change}にする`).click();
          await soon(`${scene}: ${change}にする`, () => read(page), expected(change));
          await button(page, `${change}をやめる`).click();
          await soon(`${scene}: ${change}をやめる`, () => read(page), expected());
        };
        if (scene === "Direct") await renders(change, page, operate);
        else await operate();
      }
    });

  await group("補足文を増減する", "Direct", async (page) => {
    const input = page.getByLabel("増減", { exact: true });
    const description = () =>
      input.evaluate(
        (e) => document.getElementById(e.getAttribute("aria-describedby"))?.textContent ?? null,
      );
    await soon("補足文がある", description, "消える補足");
    await button(page, "補足を切り替え").click();
    await soon("補足文を消すと、説明もなくなる", description, null);
    await button(page, "補足を切り替え").click();
    await soon("補足文を足すと、説明が付く", description, "消える補足");
  });
}
