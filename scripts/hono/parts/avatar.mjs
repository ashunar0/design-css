// Avatar の操作。React 版の check:parts のうち、画像の読み込みに関わる項目
import { settle } from "../../lib/check.mjs";
import { button } from "../helpers.mjs";

export default async function ({ group, equal, soon }) {
  await group("Avatar の画像", "Behavior", async (page) => {
    const avatar = page.getByTestId("avatar");
    // 表示している文字と、画像の色（読み込めたもの）
    const state = () =>
      avatar.evaluate((e) => {
        const image = e.querySelector("img");
        return [
          e.innerText,
          image
            ? [image.complete && image.naturalWidth > 0, image.src.match(/red|blue/)?.[0]]
            : null,
        ];
      });
    await soon("画像を読み込むと、文字を消す", state, ["", [true, "red"]]);
    await button(page, "別の画像").click();
    await soon("別の画像に変わる", state, ["", [true, "blue"]]);
    await page.getByRole("button", { name: /描き直し/ }).click();
    await settle(page);
    equal("描き直しても、画像のまま", await state(), ["", [true, "blue"]]);
    await button(page, "壊れた画像").click();
    await soon("読み込めない画像は、文字にする", state, ["佐", null]);
    await button(page, "別の画像").click();
    await soon("読み込める画像に戻すと、画像になる", state, ["", [true, "blue"]]);
    await button(page, "画像なし").click();
    await soon("画像がなくなると、文字にする", state, ["佐", null]);
  });
}
