// 端末の設定。Chromium だけで動く。テストが終わると元に戻る
import { onTestFinished, vi } from "vitest";
import { cdp } from "vitest/browser";

const setMedia = (features) =>
  cdp().send("Emulation.setEmulatedMedia", {
    features: Object.entries(features).map(([name, value]) => ({ name, value })),
  });

/** ハイコントラスト表示なら { "forced-colors": "active" }、動きを減らす設定なら { "prefers-reduced-motion": "reduce" } */
export async function emulateMedia(features) {
  onTestFinished(() => setMedia({}));
  await setMedia(features);
}

/** タイムゾーンと今の時刻。止めるのは Date だけで、setTimeout などはそのまま動く */
export async function setClock(timezoneId, now) {
  onTestFinished(async () => {
    vi.useRealTimers();
    await cdp().send("Emulation.setTimezoneOverride", { timezoneId: "" });
  });
  await cdp().send("Emulation.setTimezoneOverride", { timezoneId });
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
}

/** タッチ端末にする。(pointer: coarse) と (hover: none) に当てはまる。画面の幅は page.viewport で変える */
export async function emulateTouch() {
  onTestFinished(() => cdp().send("Emulation.setTouchEmulationEnabled", { enabled: false }));
  await cdp().send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
}

const touch = (type, touchPoints) => cdp().send("Input.dispatchTouchEvent", { type, touchPoints });

/**
 * 画面の (x, y) に指を置き、離す関数を返す。emulateTouch がなくても動く。
 * 長押しにするには、離す前に必要な時間を空ける
 */
export async function putFinger(x, y) {
  await touch("touchStart", [{ x, y }]);
  let isDown = true;
  const lift = async () => {
    if (isDown) await touch("touchEnd", []);
    isDown = false;
  };
  onTestFinished(lift);
  return lift;
}
