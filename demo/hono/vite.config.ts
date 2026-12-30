// Hono 版の見本の画面。pnpm dev:hono で起動する。React のプラグインを使わないので、設定を分けている
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: here,
  cacheDir: `${here}../../node_modules/.vite-hono-demo`,
  server: { fs: { allow: [`${here}../..`] } },
});
