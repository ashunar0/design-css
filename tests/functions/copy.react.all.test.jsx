// 本物のクリップボードへのコピー。React を使わない共通の関数なので、1 回だけ動かす
import { expect, onTestFinished, test } from "vitest";
import { cdp, page, server } from "vitest/browser";
import { createCopy } from "../../packages/core/src/functions/copy";

/** Safari と Firefox が、押したあとのコピーを受け付ける時間より長くする */
const LOADING_MS = 6000;

/** Chromium は、自動操作のときだけ許可がいる */
async function allowClipboard() {
  const { targetInfo } = await cdp().send("Target.getTargetInfo");
  const context = { browserContextId: targetInfo.browserContextId };
  onTestFinished(() => cdp().send("Browser.resetPermissions", context));
  await cdp().send("Browser.grantPermissions", {
    ...context,
    permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
  });
}

test("取得に時間がかかっても、押したときのコピーとして受け付けられる", async () => {
  if (server.browser === "chromium") await allowClipboard();
  const states = [];
  const { copy } = createCopy((state) => states.push(state), 60_000);
  const load = () =>
    new Promise((resolve) => setTimeout(() => resolve("取得した文字列"), LOADING_MS));
  document.body.innerHTML = "<button>コピー</button>";
  document.querySelector("button").addEventListener("click", () => void copy(load()));
  await page.getByRole("button").click();
  await expect.poll(() => states, { timeout: LOADING_MS + 10_000 }).toEqual(["copied"]);
});
