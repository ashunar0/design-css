// Field から入力欄に渡る、名前・説明・状態
import { mount } from "#lib";
import { expect, test } from "vitest";
import { Changing, controls, Helper } from "./scenes";

/** 属性の id が指す文 */
const textOf = (element, attribute) =>
  (element.getAttribute(attribute) ?? "")
    .split(" ")
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? "なし");
const isGroup = (name) => ["CheckboxGroup", "RadioGroup"].includes(name);
/** Field が名前と説明を付ける要素 */
const find = () =>
  document.querySelector(
    '[role="group"], [role="radiogroup"], [data-scope="field"] :is([role="combobox"], input:not([type="hidden"]), textarea)',
  );

const states = ["disabled", "invalid", "required", "readOnly"];
function read(name) {
  const control = find();
  // 複数の Checkbox を囲む要素には、状態が付かない
  const target = name === "CheckboxGroup" ? control.querySelector("input") : control;
  const isOn = (state) =>
    target.getAttribute(`aria-${state.toLowerCase()}`) === "true" ||
    target.hasAttribute(state.toLowerCase()) ||
    target.hasAttribute(`data-${state.toLowerCase()}`);
  const label = document.querySelector('[data-scope="field"][data-part="label"]');
  return {
    isNamed: isGroup(name)
      ? control.getAttribute("aria-labelledby") === label.id
      : label.htmlFor === control.id,
    states: states.filter(isOn),
    described: textOf(control, "aria-describedby"),
    // VoiceOver（iOS）はグループの説明を読み上げないので、エラーの文だけは、中の項目にも付ける
    items: isGroup(name) ? textOf(control.querySelector("input"), "aria-describedby") : [],
  };
}
/** 渡さない状態。必須は 1 つの欄のもので、FileUpload には読み取り専用がない。Slider には、必ず値がある */
const ignored = {
  CheckboxGroup: "required",
  FileUpload: "readOnly",
  Slider: "required",
  SliderRange: "required",
};

test.each(Object.keys(controls))("%s に、Field の名前・説明・状態が渡る", async (name) => {
  mount(() => <Changing Control={controls[name]} />);
  await expect.poll(find).not.toBeNull();
  for (const state of ["none", ...states, "none"]) {
    document.querySelector(`[data-set="${state}"]`).click();
    const error = state === "invalid" ? ["エラー"] : [];
    await expect
      .poll(() => read(name), { message: state })
      .toEqual({
        isNamed: true,
        states: state === "none" || ignored[name] === state ? [] : [state],
        described: [...error, "補足", ...(name === "NumberInput" ? ["円"] : [])],
        items: isGroup(name) ? error : [],
      });
    // 必須の印は、Field が表示する
    expect(document.querySelectorAll('[data-part="required-indicator"]')).toHaveLength(
      state === "required" ? 1 : 0,
    );
  }
});

test("補足文を消すと説明から外れ、足すと戻る", async () => {
  mount(Helper);
  for (const expected of [["補足"], [], ["補足"]]) {
    await expect
      .poll(() => textOf(document.querySelector("input"), "aria-describedby"))
      .toEqual(expected);
    document.querySelector("button").click();
  }
});
