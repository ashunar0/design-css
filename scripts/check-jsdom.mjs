// 使う側のテストで、画面に部品を置いただけで失敗しないことを、jsdom で確かめる。ブラウザは使わない。
//   pnpm check:jsdom
// jsdom には、showPopover や ResizeObserver などがない。部品が描画の中で呼ぶと、画面全体が表示されなくなる
import { runnerImport } from "vite";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 22)) {
  console.error(`jsdom を動かすには Node.js 22.22 以上が必要です（今は ${process.versions.node}）`);
  process.exit(1);
}
const { JSDOM } = await import("jsdom");

// Vitest の jsdom の環境と同じように、jsdom にあるものだけをグローバルに置く
const { window } = new JSDOM("<!doctype html><body></body>", {
  url: "http://localhost/",
  pretendToBeVisual: true,
});
for (const name of Object.getOwnPropertyNames(window))
  if (!(name in globalThis) || /^(navigator|Event|.+Event|EventTarget)$/.test(name))
    Object.defineProperty(globalThis, name, {
      value: window[name],
      configurable: true,
      writable: true,
    });
globalThis.window = window;

// CSS は jsdom の結果に関係しない。読み込むと runnerImport が失敗する
const noCss = {
  name: "no-css",
  enforce: "pre",
  resolveId: (id) => (/\.css(\?|$)/.test(id) ? "\0no-css" : null),
  load: (id) => (id === "\0no-css" ? "export default ''" : null),
};
const { cases, createRoot, toaster } = (
  await runnerImport("./scripts/jsdom-cases.tsx", { plugins: [noCss] })
).module;

let problems = [];
const report = (error) => problems.push(String(error));
window.addEventListener("error", (event) => report(event.error));
process.on("unhandledRejection", report);
process.on("uncaughtException", report);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const same = (title, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(
    `${ok ? "  ok " : "  NG "} ${title}${ok ? "" : `\n       期待: ${JSON.stringify(expected)}\n       実際: ${JSON.stringify(actual)}`}`,
  );
};

for (const [name, node] of Object.entries(cases)) {
  problems = [];
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container, { onUncaughtError: report });
  root.render(node);
  await wait(100);
  if (name === "Toaster") {
    toaster.create({ title: "保存しました" });
    await wait(200);
    same("Toast を表示できる", document.body.textContent.includes("保存しました"), true);
  } else same(`${name}: 描画される`, container.childElementCount > 0, true);
  root.unmount();
  await wait(20);
  container.remove();
  same(`${name}: エラーがない`, [...new Set(problems)], []);
}
console.log(failed ? `${failed} 件の問題があります` : "すべて確認できました");
process.exit(failed ? 1 : 0);
