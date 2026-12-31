// CSS だけの確認。CSS は Hono 版と共通なので、React 版だけで動かす
import "@design-css/styles/toast.css";
import { mount } from "#lib";
import { expect, onTestFinished, test } from "vitest";
import { App } from "./scenes";
import { show, toast } from "./toast";

test("--ui-toast-offset-bottom で、画面の下端からの距離が変わる", async () => {
  mount(App);
  await show("通知");
  const bottom = () => innerHeight - toast("通知").element().getBoundingClientRect().bottom;
  await expect.poll(bottom).toBe(16);
  const { style } = document.documentElement;
  onTestFinished(() => void style.removeProperty("--ui-toast-offset-bottom"));
  style.setProperty("--ui-toast-offset-bottom", "80px");
  await expect.poll(bottom).toBe(80);
});
