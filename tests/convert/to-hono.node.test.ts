// React 版から Hono 版への変換。生成した結果がコミットしたものと同じかは、pnpm check:hono で確認する
import { expect, test } from "vitest";
import { toHono } from "../../scripts/lib/to-hono.mjs";

const convert = (source: string) =>
  toHono(`import { useId } from "react";\n${source}`, "sample.tsx", {
    types: "../jsx",
    state: "../lib/state",
    resolve: (from: string) => from,
  });

test("状態を読む属性を computed で包む", () => {
  expect(convert("const A = () => <p hidden={isOpen()} />;")).toContain(
    "hidden={computed(() => isOpen())}",
  );
});

test("状態を読む中身を Dynamic で包む", () => {
  expect(convert("const A = () => <p>{text()}</p>;")).toContain(
    "<Dynamic>{() => text()}</Dynamic>",
  );
});

test("イベントの中で読む状態は包まない", () => {
  expect(convert("const A = () => <button onClick={() => set(!isOpen())} />;")).not.toContain(
    "computed",
  );
});

test("変換できない書き方は、行番号を付けて失敗する", () => {
  expect(() => convert("const A = () => <p hidden={read(useName())} />;")).toThrow(
    /^sample\.tsx:2 /,
  );
});
