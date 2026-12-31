// IconButton の名前
import { IconButton } from "#ui/icon-button";
import { expect, test } from "vitest";
import { parse } from "../html/parse";

test("渡された aria-label より、label を優先する", () => {
  // Zag.js は、asChild で渡したボタンに、英語の aria-label を付けることがある
  const body = parse(() => <IconButton label="閉じる" {...{ "aria-label": "Close" }} />);
  expect(body.querySelector("button").getAttribute("aria-label")).toBe("閉じる");
});
