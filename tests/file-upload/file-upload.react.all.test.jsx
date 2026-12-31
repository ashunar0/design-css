// CSS は React 版と Hono 版で同じなので、React 版だけで動かす
import "@design-css/styles/file-upload.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { file, state, upload } from "./files";
import { Form } from "./scenes";

// 32265b8: Firefox は、:has() の判定をファイルを足したあとも変えないので、一覧がドロップする場所に重なっていた
test("ドロップする場所、一覧、理由、後ろのボタンが、重ならずに上から並ぶ", async () => {
  mount(Form);
  const expectStacked = (count) => {
    const boxes = [
      ...document.querySelectorAll(
        '[data-part="dropzone"], [data-part="item-group"], [type="submit"]',
      ),
    ].map((e) => e.getBoundingClientRect());
    expect(boxes).toHaveLength(count);
    for (const [index, box] of boxes.slice(1).entries())
      expect(box.top).toBeGreaterThanOrEqual(boxes[index].bottom);
  };
  // 受け付けないファイルも同時に足すと、Firefox でも判定が変わり、不具合を見つけられない
  await upload(file("a.pdf"));
  await expect.poll(state).toEqual([["a.pdf"], [], ["a.pdf"]]);
  expectStacked(3);
  await upload(file("b.txt", { type: "text/plain" }));
  await expect.poll(state).toEqual([["a.pdf"], ["b.txt"], ["a.pdf"]]);
  expectStacked(4);
});
