// 撮影した画像を変更前と比べ、違いのある場所だけを切り抜いて、1 つのページに並べる
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";

const images = (folder) =>
  existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(".png")) : [];

/** ブラウザの中で動かす。2 枚の画素を比べ、違いのある範囲を返す。縦に離れた違いは、別の範囲にする */
async function findRegions(sources) {
  const bitmaps = await Promise.all(
    sources.map(async (source) => createImageBitmap(await (await fetch(source)).blob())),
  );
  const width = Math.max(...bitmaps.map((bitmap) => bitmap.width));
  const height = Math.max(...bitmaps.map((bitmap) => bitmap.height));
  const [a, b] = bitmaps.map((bitmap) => {
    const context = new OffscreenCanvas(width, height).getContext("2d");
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, width, height).data;
  });
  const regions = [];
  for (let index = 0; index < a.length; index += 4) {
    let gap = 0;
    for (let i = index; i < index + 4; i++) gap = Math.max(gap, Math.abs(a[i] - b[i]));
    if (gap === 0) continue;
    const x = (index / 4) % width;
    const y = Math.floor(index / 4 / width);
    let region = regions.at(-1);
    if (!region || y - region.bottom > 80)
      regions.push((region = { left: x, right: x, top: y, bottom: y, count: 0, max: 0 }));
    region.left = Math.min(region.left, x);
    region.right = Math.max(region.right, x);
    region.bottom = y;
    region.count++;
    region.max = Math.max(region.max, gap);
  }
  // 変更がなくても、数画素の色がわずかに変わることがある。薄い色の変更は、変わった画素の数でわかる
  const changed = regions.filter(({ count, max }) => max > 8 || count > 100);
  const space = 24;
  return changed.map(({ left, right, top, bottom }) => {
    const [x, y] = [Math.max(0, left - space), Math.max(0, top - space)];
    return {
      x,
      y,
      width: Math.min(width, right + space) - x,
      height: Math.min(height, bottom + space) - y,
    };
  });
}

/** before と after のフォルダを比べ、結果を html に書く。page は、画素を比べるために使うブラウザのページ */
export async function compareShots(page, before, after, html) {
  const names = [...new Set([...images(before), ...images(after)])].sort();
  const changed = [];
  for (const name of names) {
    const files = [`${before}/${name}`, `${after}/${name}`];
    if (!files.every(existsSync)) {
      changed.push({ name, files, regions: [] });
      continue;
    }
    const contents = files.map((file) => readFileSync(file));
    if (contents[0].equals(contents[1])) continue;
    const sources = contents.map(
      (content) => `data:image/png;base64,${content.toString("base64")}`,
    );
    const regions = await page.evaluate(findRegions, sources);
    if (regions.length > 0) changed.push({ name, files, regions });
  }

  const url = (file) => relative(`${html}/..`, file);
  const section = ({ name, files, regions }) => {
    const links = files.map((file, index) =>
      existsSync(file)
        ? `<a href="${url(file)}">${["変更前", "変更後"][index]}の全体</a>`
        : `${["変更前", "変更後"][index]}の画像はありません`,
    );
    const rows = regions.map(({ x, y, width, height }) => {
      const crop = (title, shown) => {
        const layers = shown.map(
          (file) => `<img src="${url(file)}" alt="" style="left: -${x}px; top: -${y}px">`,
        );
        const size = `width: ${width}px; height: ${height}px`;
        return `<figure><figcaption>${title}</figcaption><div style="${size}">${layers.join("")}</div></figure>`;
      };
      return `<div class="row">${crop("変更前", [files[0]])}${crop("変更後", [files[1]])}${crop("違い", files)}</div>`;
    });
    return `<section><h2>${name}</h2><p>${links.join(" / ")}</p>${rows.join("\n")}</section>`;
  };
  writeFileSync(
    html,
    `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<title>画像の違い（${changed.length} 枚）</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 24px; }
  h2 { margin-top: 32px; font-size: 16px; }
  .row { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; }
  figure { margin: 0; }
  figure div { position: relative; overflow: hidden; outline: 1px solid #ccc; }
  figure img { position: absolute; }
  /* 2 枚を重ねて差を計算し、明るくする。同じところは黒になる */
  figure div:has(img + img) { isolation: isolate; filter: brightness(4); }
  img + img { mix-blend-mode: difference; }
</style>
<h1>画像の違い（${names.length} 枚のうち ${changed.length} 枚）</h1>
${changed.map(section).join("\n")}
</html>
`,
  );
  return { total: names.length, changed: changed.map(({ name }) => name) };
}
