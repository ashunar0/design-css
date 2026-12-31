// functions だけを使うアプリに、コンポーネントや Zag.js が含まれないことの確認
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { expect, test } from "vitest";

const ENTRY = "\0entry";
/** 入口だけを読み込んでビルドし、functions の外から含まれたファイルとパッケージを返す */
async function contentsOf(folder, external = []) {
  const entry = fileURLToPath(
    new URL(`../../packages/${folder}/src/functions/index.ts`, import.meta.url),
  );
  const { output } = await build({
    configFile: false,
    logLevel: "error",
    plugins: [
      {
        name: "entry",
        resolveId: (source) => (source === ENTRY ? source : null),
        load: (id) => (id === ENTRY ? `export * from ${JSON.stringify(entry)}` : null),
      },
    ],
    build: {
      write: false,
      rolldownOptions: { input: ENTRY, external, preserveEntrySignatures: "strict" },
    },
  });
  return output
    .flatMap(({ modules, imports }) => [...Object.keys(modules), ...imports])
    .filter((file) => file !== ENTRY && !file.includes("/src/functions/"));
}

test("functions に、ほかのファイルやパッケージが含まれない", async () => {
  expect(await contentsOf("core")).toEqual([]);
  expect(await contentsOf("react", [/^react/])).toEqual(["react"]);
  expect(await contentsOf("hono", [/^hono/])).toEqual(["hono/jsx/signal"]);
});
