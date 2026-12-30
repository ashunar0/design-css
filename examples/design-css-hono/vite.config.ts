import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss()],
  // デザインの CSS は、React 版の examples/design-css/designs/ を読み込む
  server: { port: 5393, strictPort: true, fs: { allow: [".", "../design-css/designs"] } },
  preview: { port: 5393, strictPort: true },
});
