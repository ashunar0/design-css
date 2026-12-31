import { resolve } from "node:path";
import type { BrowserCommand } from "vitest/node";

type Scene = () => unknown;

/** document のない Node.js で、テストの見本をサーバーの HTML にする。file はリポジトリのルートからの場所 */
export const serverHtml: BrowserCommand<[file: string, name: string]> = async (
  { project },
  file,
  name,
) => {
  const root = project.vite.config.root;
  const library = project.name.split(" ")[0];
  const scenes = await project.import<Record<string, Scene>>(resolve(root, file));
  const { toHtml } = await project.import<{ toHtml: (scene?: Scene) => string }>(
    resolve(root, `tests/lib/${library}-server.js`),
  );
  return toHtml(scenes[name]);
};

declare module "vitest/browser" {
  interface BrowserCommands {
    serverHtml: (file: string, name: string) => Promise<string>;
  }
}
