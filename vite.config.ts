import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * ほかの worktree。監視すると、その中の tsconfig.json が変わったときに、開いているページが再読み込みされる。
 * worktree の中で動かしたときに自分のファイルを外さないよう、このフォルダからの場所で書く
 */
const worktrees = fileURLToPath(new URL(".claude/worktrees/**", import.meta.url));

export default defineConfig({
  plugins: [react()],
  server: { watch: { ignored: [worktrees] } },
  // 指定しないと、examples/ や scripts/ の HTML まで依存を調べる
  optimizeDeps: { entries: ["index.html"] },
});
