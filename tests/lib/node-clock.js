// Node.js のタイムゾーンと今の時刻。ブラウザでは device.js の setClock を使う
import { onTestFinished, vi } from "vitest";

export function setClock(timezoneId, now) {
  onTestFinished(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });
  vi.stubEnv("TZ", timezoneId);
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
}
