// Hono 版への変換の確認。すべての見本で、React 版と Hono 版のサーバーの HTML を比べる
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";
import { expect, test } from "vitest";
import { difference } from "./difference";
import { samples } from "./samples";

const path = (name) => fileURLToPath(new URL(`../../${name}`, import.meta.url));

// Hono 版の全コンポーネントを変換するので、負荷が高いと 5 秒を超える
test("サーバーの HTML が、React 版と Hono 版で同じ", { timeout: 60_000 }, async () => {
  // このテストは React 版の設定で動くので、Hono 版は、別の設定で読み込む
  const { module: hono } = await runnerImport(path("tests/html/samples.js"), {
    configFile: false,
    oxc: { jsx: { runtime: "automatic", importSource: "hono/jsx" } },
    resolve: {
      alias: {
        "#ui": path("packages/hono/src/generated/components"),
        "#server": path("tests/lib/hono-server.js"),
        "#jsx": "hono/jsx",
      },
    },
  });
  expect(Object.keys(hono.samples)).toEqual(Object.keys(samples));
  const differences = Object.entries(samples)
    // form の action に関数を渡すと、React だけが、送信を止める script を足す
    .filter(([, html]) => !html.includes("React form unexpectedly submitted"))
    .map(([name, html]) => [name, difference(html, hono.samples[name])]);
  expect(differences.filter(([, found]) => found.length > 0)).toEqual([]);
});
