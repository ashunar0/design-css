import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const STYLES = fileURLToPath(new URL("../../packages/styles", import.meta.url));
// Vitest は実在するファイルだけをたどるので、このファイルにクエリを付けた名前にする
const MODULE = `${fileURLToPath(import.meta.url)}?entry=`;
const LAYERS = "?layers.css";

/**
 * コンポーネントごとの CSS（packages/styles/entries/）と styles.css の @import を、JavaScript の import に展開する。
 * --changed は @import の先をたどらないので、展開しないと、button.css を変えても Dialog のテストが選ばれない
 */
export const cssEntries: Plugin = {
  name: "css-entries",
  enforce: "pre",
  async resolveId(source, importer) {
    if (source.endsWith(LAYERS)) return source;
    if (!source.startsWith("@design-css/styles/")) return;
    const found = await this.resolve(source, importer, { skipSelf: true });
    const name = found?.id.match(/\/styles\/(entries\/[\w-]+|styles)\.css$/)?.[1];
    return name ? MODULE + name : found;
  },
  load(id) {
    // レイヤーの順番だけを取り出す。どの CSS よりも先に読み込む
    if (id.endsWith(LAYERS))
      return readFileSync(id.slice(0, -LAYERS.length), "utf8")
        .match(/^@layer .+;$/gm)!
        .join("\n");
    if (!id.startsWith(MODULE)) return;
    const file = `${STYLES}/${id.slice(MODULE.length)}.css`;
    const paths = [...readFileSync(file, "utf8").matchAll(/^@import "(.+)";$/gm)];
    return [file + LAYERS, ...paths.map(([, path]) => resolve(dirname(file), path!))]
      .map((path) => `import ${JSON.stringify(path)};`)
      .join("\n");
  },
};
