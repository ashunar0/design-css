// Progress の動き。CSS は React 版と Hono 版で同じなので、React 版だけで確認する
import "../../designs/hisui.css";
import "@design-css/styles/progress.css";
import { mount } from "#lib";
import { Progress } from "#ui/progress";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { emulateMedia } from "../lib/device.js";

test("終わりがわからない処理では帯が横に動き、動きを減らす設定では濃さだけが変わる", async () => {
  mount(() => <Progress label="接続中" value={null} />);
  const track = page.getByRole("progressbar");
  await expect.element(track).toBeVisible();
  const state = () => {
    const range = track.element().firstElementChild;
    const [animation] = range.getAnimations();
    return [animation?.animationName, range.offsetWidth === track.element().offsetWidth];
  };
  await emulateMedia({ "prefers-reduced-motion": "no-preference" });
  await expect.poll(state).toEqual(["ui-progress-slide", false]);
  await emulateMedia({ "prefers-reduced-motion": "reduce" });
  await expect.poll(state).toEqual(["ui-progress-fade", true]);
});
