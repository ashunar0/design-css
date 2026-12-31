// Hono 版だけの確認。signal をそのまま渡したとき、値が変わっても、コンポーネントを描き直さない。
// 描き直しは、React 版のコンポーネントの書き方しだいで起きるので、コンポーネントごとに確認する
import { mount } from "#lib";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";
import { Checkbox } from "#ui/checkbox";
import { DatePicker } from "#ui/date-picker";
import { Field } from "#ui/field";
import { Input } from "#ui/input";
import { NumberInput } from "#ui/number-input";
import { PasswordInput } from "#ui/password-input";
import { RadioGroup } from "#ui/radio-group";
import { Switch } from "#ui/switch";

const all = (selector) => [...document.querySelectorAll(selector)];
const input = () => document.querySelector("input");

/** 最初の表示を待ち、signal を変えたあとの表示と、描き直したコンポーネントを確認する */
async function check(Scene, read, first, ...steps) {
  mount(Scene);
  await expect.poll(read).toEqual(first);
  expect(window.renderNames).not.toEqual([]);
  for (const [change, expected] of steps) {
    window.renderNames = [];
    change();
    await expect.poll(read).toEqual(expected);
    expect(window.renderNames).toEqual([]);
  }
}

test("Checkbox と Switch", async () => {
  const checked = signal(false);
  const mixed = signal(true);
  await check(
    () => (
      <div>
        <Checkbox checked={checked} indeterminate={mixed} onChange={() => {}}>
          同意
        </Checkbox>
        <Switch checked={checked} onChange={() => {}}>
          通知
        </Switch>
      </div>
    ),
    () => [...all("input").map((e) => e.checked), input()?.indeterminate],
    [false, false, true],
    [() => (checked.value = true), [true, true, true]],
    [() => (mixed.value = false), [true, true, false]],
  );
});

test("RadioGroup", async () => {
  const plan = signal("month");
  const items = [
    { label: "月払い", value: "month" },
    { label: "年払い", value: "year" },
  ];
  await check(
    () => <RadioGroup aria-label="支払い" items={items} value={plan} onChange={() => {}} />,
    () => all("input").map((e) => e.checked),
    [true, false],
    [() => (plan.value = "year"), [false, true]],
    [() => (plan.value = null), [false, false]],
  );
});

test("NumberInput", async () => {
  const price = signal("1000");
  const max = signal(5000);
  await check(
    () => <NumberInput aria-label="単価" value={price} max={max} onValueChange={() => {}} />,
    () => [input()?.value, input()?.validationMessage],
    ["1,000", ""],
    [() => (price.value = "2000"), ["2,000", ""]],
    [() => (max.value = 1500), ["2,000", "1,500 以下の数字を入力してください。"]],
  );
});

test("PasswordInput", async () => {
  const value = signal("abc");
  const disabled = signal(false);
  const button = () => document.querySelector("button");
  await check(
    () => (
      <PasswordInput
        aria-label="パスワード"
        value={value}
        disabled={disabled}
        onChange={() => {}}
      />
    ),
    () => [input()?.value, input()?.type, button()?.disabled],
    ["abc", "password", false],
    [() => (value.value = "abcd"), ["abcd", "password", false]],
    [() => button().click(), ["abcd", "text", false]],
    [() => (disabled.value = true), ["abcd", "text", true]],
  );
});

test("DatePicker", async () => {
  const value = signal(["2026-12-28"]);
  const disabled = signal(false);
  await check(
    () => (
      <DatePicker.Root value={value} disabled={disabled} onValueChange={() => {}}>
        <DatePicker.Control>
          <DatePicker.Input aria-label="日付" />
          <DatePicker.Trigger />
        </DatePicker.Control>
        <DatePicker.Content />
      </DatePicker.Root>
    ),
    () => [input()?.value, input()?.disabled],
    ["2026/12/28", false],
    [() => (value.value = ["2027-01-05"]), ["2027/01/05", false]],
    [() => (disabled.value = true), ["2027/01/05", true]],
  );
});

test("Field", async () => {
  const invalid = signal(false);
  const required = signal(false);
  await check(
    () => (
      <Field.Root invalid={invalid} required={required}>
        <Field.Label>
          件名
          <Field.RequiredIndicator />
        </Field.Label>
        <Field.Input />
        <Field.ErrorText>入力してください</Field.ErrorText>
      </Field.Root>
    ),
    () => [
      input()?.getAttribute("aria-invalid"),
      input()?.required,
      document.querySelector('[data-part="error-text"]')?.textContent,
      all('[data-part="required-indicator"]').length,
    ],
    [null, false, "", 0],
    [() => (invalid.value = true), ["true", false, "入力してください", 0]],
    [() => (required.value = true), ["true", true, "入力してください", 1]],
  );
});

test("Input", async () => {
  const value = signal("abc");
  const invalid = signal(false);
  await check(
    () => <Input aria-label="件名" value={value} invalid={invalid} onChange={() => {}} />,
    () => [input()?.value, input()?.getAttribute("aria-invalid")],
    ["abc", null],
    [() => (value.value = "abcd"), ["abcd", null]],
    [() => (invalid.value = true), ["abcd", "true"]],
  );
});
