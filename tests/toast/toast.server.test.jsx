// サーバーでの動き。document がない Node.js で動かす
import { toaster } from "#ui/toast";
import { expect, test } from "vitest";

test("サーバーで呼んでも、通知がメモリに残らない。返り値はブラウザと同じ", async () => {
  expect(toaster.create({ id: "a", title: "通知" })).toBe("a");
  const { unwrap } = toaster.promise(Promise.resolve("保存"), { loading: { title: "保存中" } });
  expect(await unwrap()).toBe("保存");
  expect([toaster.getCount(), toaster.getVisibleToasts()]).toEqual([0, []]);
});
