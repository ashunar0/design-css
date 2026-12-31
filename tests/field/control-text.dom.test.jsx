// 項目の名前と補足文。<label> の中の文字はすべて名前になるので、補足文は名前から外し、説明にする
import { mount } from "#lib";
import { expect, test } from "vitest";
import { Checkbox } from "#ui/checkbox";
import { RadioGroup } from "#ui/radio-group";
import { Switch } from "#ui/switch";

const Pair = ({ Control }) => (
  <div>
    <Control>ラベルだけ</Control>
    <Control description="補足文">補足文あり</Control>
    <Control.Root>
      <Control.Control aria-describedby="note" />
      <Control.Label id="own">id を指定</Control.Label>
      <Control.Description>補足文</Control.Description>
    </Control.Root>
    <p id="note">注意</p>
  </div>
);
const Radio = () => (
  <div>
    <RadioGroup
      aria-label="支払い"
      items={[
        { value: "1", label: "ラベルだけ" },
        { value: "2", label: "補足文あり", description: "補足文" },
      ]}
    />
    <RadioGroup.Root aria-label="組み立てる書き方">
      <RadioGroup.Item value="3">
        <RadioGroup.ItemControl aria-describedby="note" />
        <RadioGroup.ItemText id="own">id を指定</RadioGroup.ItemText>
        <RadioGroup.ItemDescription>補足文</RadioGroup.ItemDescription>
      </RadioGroup.Item>
    </RadioGroup.Root>
    <p id="note">注意</p>
  </div>
);

test.each([
  ["Checkbox", () => <Pair Control={Checkbox} />],
  ["Switch", () => <Pair Control={Switch} />],
  ["RadioGroup", Radio],
])("%s の補足文は、名前ではなく説明になる", async (_, Scene) => {
  mount(Scene);
  /** aria-labelledby などが指す文 */
  const text = (input, name) =>
    input
      .getAttribute(name)
      ?.split(" ")
      .map((id) => document.getElementById(id)?.textContent ?? "なし") ?? null;
  await expect
    .poll(() =>
      [...document.querySelectorAll("input")].map((input) => [
        text(input, "aria-labelledby"),
        text(input, "aria-describedby"),
      ]),
    )
    .toEqual([
      // <label> の中の文字が、そのまま名前になる
      [null, null],
      [["補足文あり"], ["補足文"]],
      [["id を指定"], ["補足文", "注意"]],
    ]);
});
