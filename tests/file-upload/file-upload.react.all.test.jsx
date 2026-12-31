// CSS は React 版と Hono 版で同じなので、React 版だけで動かす
import "@design-css/styles/file-upload.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { file, state, upload } from "./files";
import { Form } from "./scenes";

// 32265b8: Firefox は、:has() の判定をファイルを足したあとも変えないので、一覧がドロップする場所に重なっていた
test("ドロップする場所、一覧、理由、後ろのボタンが、重ならずに上から並ぶ", async () => {
  mount(Form);
  await upload(file("a.pdf"), file("b.txt"));
  await expect.poll(state).toEqual([["a.pdf"], ["b.txt"], ["a.pdf"]]);
  const boxes = [
    ...document.querySelectorAll(
      '[data-part="dropzone"], [data-part="item-group"], [type="submit"]',
    ),
  ].map((e) => e.getBoundingClientRect());
  expect(boxes).toHaveLength(4);
  for (const [index, box] of boxes.slice(1).entries())
    expect(box.top).toBeGreaterThanOrEqual(boxes[index].bottom);
});
