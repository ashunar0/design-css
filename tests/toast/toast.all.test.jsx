// Dialog と一緒に使うときの、ブラウザで差がある動き
import "@design-css/styles/dialog.css";
import "@design-css/styles/toast.css";
import { mount } from "#lib";
import { toaster } from "#ui/toast";
import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { App, Removable } from "./scenes";
import {
  button,
  close,
  dialogs,
  moveAway,
  placeOf,
  region,
  settled,
  show,
  titles,
  toast,
} from "./toast";

test("Dialog を開くと、通知が中に移って押せる。閉じると外に戻り、要素は作り直さない", async () => {
  mount(App);
  await show("先の通知");
  const first = toast("先の通知").element();
  const list = region();
  await button("外側を開く").click();
  await expect.poll(() => placeOf(first)).toBe("外側");
  await button("通知する").click();
  // Firefox は、表示された直後の通知を押すと、背面を押したとみなして Dialog も閉じる
  await settled("中からの通知");
  await close("中からの通知").click();
  await expect.poll(titles).toEqual(["先の通知"]);
  expect(dialogs()).toEqual(["外側"]);

  await userEvent.keyboard("{Escape}");
  await expect.poll(dialogs).toEqual([]);
  await expect.poll(() => placeOf(first)).toBeUndefined();
  expect([toast("先の通知").element() === first, region() === list]).toEqual([true, true]);
  await close("先の通知").click();
  await expect.poll(titles).toEqual([]);
});

// Safari は、マウスを乗せたまま移した要素から離れても mouseout を発火せず、通知が消えなくなった
test("マウスを乗せたまま Dialog に移しても、離れると時間が進んで消える", async () => {
  mount(App);
  await moveAway();
  const id = await show("乗せた通知");
  await userEvent.hover(toast("乗せた通知"));
  const isPaused = () => toaster.getVisibleToasts()[0]?.paused;
  await expect.poll(isPaused).toBe(true);
  // 止まっている間は、表示時間を短くしても消えない
  toaster.update(id, { title: "乗せた通知", duration: 300 });
  button("外側を開く").element().click();
  await expect.poll(() => placeOf(toast("乗せた通知").element())).toBe("外側");
  await settled("乗せた通知");
  expect(isPaused()).toBe(true);
  await moveAway();
  await expect.poll(titles).toEqual([]);
});

// 中にフォーカスがあるまま移すと blur が届かず、離れたあとも消えなくなった（Firefox と WebKit）
test("中にフォーカスがあるまま Dialog を外しても、フォーカスが離れると時間が進んで消える", async () => {
  mount(Removable);
  await moveAway();
  const id = await show("操作中の通知");
  expect(placeOf(toast("操作中の通知").element())).toBe("外側");
  close("操作中の通知").element().focus();
  const isPaused = () => toaster.getVisibleToasts()[0]?.paused;
  await expect.poll(isPaused).toBe(true);
  // 止まっている間は、表示時間を短くしても消えない
  toaster.update(id, { title: "操作中の通知", duration: 300 });
  button("外す").element().click();
  await expect.poll(dialogs).toEqual([]);
  // React は、元のフォーカスを通知の中に戻す。戻った間は、時間が止まったままでよい
  button("外のボタン").element().focus();
  await expect.poll(titles).toEqual([]);
});
