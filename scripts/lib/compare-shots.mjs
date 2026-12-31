// 撮影した画像を変更前と比べ、違いのある画像だけを 1 つのページに並べる
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";

const images = (folder) =>
  existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(".png")) : [];

/** 画素が同じなら、PNG の内容も同じになる。違いのある画像の名前を返す */
export function compareShots(before, after, page) {
  const names = [...new Set([...images(before), ...images(after)])].sort();
  const files = (name) => [`${before}/${name}`, `${after}/${name}`];
  const changed = names.filter((name) => {
    const [a, b] = files(name);
    return !(existsSync(a) && existsSync(b) && readFileSync(a).equals(readFileSync(b)));
  });

  const image = (file) => `<img src="${relative(`${page}/..`, file)}" alt="" loading="lazy">`;
  const figure = (title, content) => `<figure><figcaption>${title}</figcaption>${content}</figure>`;
  const section = (name) => {
    const [a, b] = files(name);
    const parts = [
      existsSync(a) ? figure("変更前", image(a)) : "",
      existsSync(b) ? figure("変更後", image(b)) : "",
      existsSync(a) && existsSync(b)
        ? figure("違い", `<div class="difference">${image(a)}${image(b)}</div>`)
        : "",
    ];
    return `<section><h2>${name}</h2><div class="row">${parts.join("")}</div></section>`;
  };
  writeFileSync(
    page,
    `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<title>画像の違い（${changed.length} 枚）</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 24px; }
  h2 { font-size: 16px; }
  .row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  figure { margin: 0; }
  img { display: block; max-width: 100%; border: 1px solid #ccc; }
  /* 2 枚を重ねて差を計算する。同じところは黒になる */
  .difference { position: relative; isolation: isolate; filter: brightness(4); }
  .difference img { border-color: transparent; }
  .difference img + img { position: absolute; inset: 0 auto auto 0; mix-blend-mode: difference; }
</style>
<h1>画像の違い（${names.length} 枚のうち ${changed.length} 枚）</h1>
${changed.map(section).join("\n")}
</html>
`,
  );
  return { total: names.length, changed };
}
