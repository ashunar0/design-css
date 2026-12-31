import { fileURLToPath } from "node:url";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { serverHtml } from "./tests/lib/commands.ts";
import { countRenders } from "./tests/lib/count-renders.ts";

const path = (name: string) => fileURLToPath(new URL(name, import.meta.url));
/** BROWSERS=chromium のように選べる。省略すると 3 つ */
const browsers = (process.env.BROWSERS ?? "chromium,firefox,webkit").split(",");

/** 同じテストを、React 版と Hono 版のそれぞれに対して動かす。#ui がコンポーネント、#jsx が useState など、#lib が描画の方法 */
const project = (name: string, other: string, ui: string, jsx: string) => ({
  plugins: name === "hono" ? [countRenders] : [],
  oxc: { jsx: { runtime: "automatic" as const, importSource: jsx } },
  resolve: { alias: { "#ui": path(ui), "#lib": path(`tests/lib/${name}.js`), "#jsx": jsx } },
  // 途中で依存を見つけると、ページが読み込み直される
  optimizeDeps: {
    include:
      name === "react" ? ["react", "react-dom", "react-dom/client", "react/jsx-dev-runtime"] : [],
    exclude: name === "hono" ? ["hono"] : [],
  },
  test: {
    name,
    include: ["tests/**/*.test.{ts,jsx}"],
    // tabs.hono.test.jsx のように書くと、そちらだけで動かす
    exclude: [`tests/**/*.${other}.test.*`],
    setupFiles: ["tests/lib/setup.js"],
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright({ actionTimeout: 5_000 }),
      commands: { serverHtml },
      viewport: { width: 1280, height: 900 },
      instances: browsers.map((browser) => ({ browser: browser as "chromium" })),
    },
  },
});

export default defineConfig({
  test: {
    // --changed のときに、全部を動かすファイル。共通の CSS は @import で読み込むので、使うテストをたどれない
    forceRerunTriggers: [
      "**/package.json",
      "**/vitest.config.*",
      "**/packages/styles/*.css",
      "**/packages/styles/components/*.css",
      "**/packages/styles/components/popup/*.css",
    ],
    projects: [
      project("react", "hono", "packages/react/src/components", "react"),
      project("hono", "react", "packages/hono/src/generated/components", "hono/jsx"),
    ],
  },
});
