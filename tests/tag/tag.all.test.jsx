// Tag の基本の操作
import "@design-css/styles/tag.css";
import { mount } from "#lib";
import { expect, test } from "vitest";
import { page, server, userEvent } from "vitest/browser";
import { Removable } from "./scenes";

const remove = (name) => page.getByRole("button", { name: `${name}を外す` });

test("外すと、次、前、指定した要素の順にフォーカスが移る", async () => {
  mount(Removable);
  (await remove("承認待ち").findElement()).focus();
  await userEvent.keyboard("{Enter}");
  await expect.element(remove("差し戻し")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect.element(remove("下書き")).toHaveFocus();
  await userEvent.keyboard("[Space]");
  const reset = page.getByRole("button", { name: "元に戻す" });
  await expect.element(reset).toHaveFocus();

  // c7de97f: Enter を押し続けると、フォーカスが移った先の Tag まで続けて外れていた。1 つだけ外す
  await userEvent.keyboard("{Enter}");
  (await remove("下書き").findElement()).focus();
  await userEvent.keyboard("{Enter>6/}");
  await expect.element(remove("承認待ち")).toHaveFocus();
  await expect.element(remove("差し戻し")).toBeVisible();

  // Safari は、クリックしたボタンではなく、外側の Group にフォーカスを置く。そこから動かさない
  await remove("承認待ち").click();
  await expect
    .element(server.browser === "webkit" ? page.getByRole("group") : remove("差し戻し"))
    .toHaveFocus();
});
