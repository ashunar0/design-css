// 公開する 5 つのパッケージを、同じバージョンにする。examples/ が読み込むバージョンと .tgz の名前も変える。
//   pnpm set-version 0.1.0
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const next = process.argv[2];
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(next ?? "")) {
  console.error("バージョンを 0.1.0 の形で指定してください");
  process.exit(1);
}
const names = readdirSync("packages", { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith("."))
  .map((e) => e.name);
const current = JSON.parse(readFileSync("packages/core/package.json", "utf8")).version;
const edit = (path, change) => writeFileSync(path, change(readFileSync(path, "utf8")));

for (const name of names)
  edit(`packages/${name}/package.json`, (json) =>
    json.replace(/"version": "[^"]*"/, `"version": "${next}"`),
  );
for (const app of readdirSync("examples")) {
  edit(`examples/${app}/package.json`, (json) =>
    json.replace(/("@design-css\/[^"]+": ")[^"]*"/g, `$1${next}"`),
  );
  edit(`examples/${app}/pnpm-workspace.yaml`, (yaml) =>
    yaml.replaceAll(`-${current}.tgz`, `-${next}.tgz`),
  );
}
console.log(`${names.length} パッケージを ${current} から ${next} に変えました`);
