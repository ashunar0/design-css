// パッケージの README にあるコードの例を、アプリのファイルとして取り出すときの共通の処理
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** 例を使うアプリの tsconfig.json。利用側で多い、厳しめの設定にする */
export const exampleOptions = (jsx) => ({
  target: "es2023",
  lib: ["ES2023", "DOM", "DOM.Iterable"],
  module: "esnext",
  moduleResolution: "bundler",
  types: ["vite/client"],
  strict: true,
  exactOptionalPropertyTypes: true,
  noUncheckedIndexedAccess: true,
  noUnusedLocals: true,
  noEmit: true,
  ...(jsx && { jsx: "react-jsx", jsxImportSource: jsx }),
});

/**
 * コードのうち、先頭の行が「// src/main.tsx」の形のものを、folder の同じ場所に書き出す。
 * @returns 書き出したファイルの場所と、場所が書かれていない ts・tsx のコードの先頭の行
 */
export function writeExamples(name, folder) {
  const paths = [];
  const unnamed = [];
  const text = readFileSync(`packages/${name}/README.md`, "utf8");
  for (const [, language, code] of text.matchAll(/^```(\w+)\n([\s\S]*?)^```/gm)) {
    const path = code.match(/^(?:\/\/|\/\*) (src\/[\w.-]+)/)?.[1];
    if (path) {
      mkdirSync(dirname(join(folder, path)), { recursive: true });
      writeFileSync(join(folder, path), code);
      paths.push(path);
    } else if (/^tsx?$/.test(language)) unnamed.push(code.split("\n")[0]);
  }
  return { paths, unnamed };
}
