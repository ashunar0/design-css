// React 版から Hono 版への変換。生成した結果がコミットしたものと同じかは、pnpm check:hono で確認する
import { describe, expect, test } from "vitest";
import { toHono } from "../../scripts/lib/to-hono.mjs";

const convert = (source) =>
  toHono(`import { useId } from "react";\n${source}`, "sample.tsx", {
    types: "../jsx",
    state: "../lib/state",
    resolve: (from) => from,
  });
/** JSX の 1 つの要素だけを変換した結果 */
const element = (jsx) =>
  convert(`const A = (props) => ${jsx};`).match(/const A = \(props\) => ([^]*);$/)[1];

describe("状態を読む式は、そこだけが更新されるように包む", () => {
  test.each([
    ["属性", "<p hidden={isOpen()} />", "<p hidden={computed(() => isOpen())} />"],
    ["渡された値", "<p title={read(title)} />", "<p title={computed(() => read(title))} />"],
    ["中身", "<p>{text()}</p>", "<p><Dynamic>{() => text()}</Dynamic></p>"],
    ["Part の zag", "<Part zag={api().get()} />", "<Part zag={() => api().get()} />"],
  ])("%s", (_, before, after) => {
    expect(element(before)).toBe(after);
  });

  test.each([
    ["状態を読まない式", "<p hidden={props.hidden} />"],
    ["イベント", "<button onClick={() => set(!isOpen())} />"],
    ["イベントだけで状態を読む要素", "<p>{props.a && <b onClick={() => set(isOpen())} />}</p>"],
    ["読む関数をそのまま渡す属性", "<Row item={() => item()} />"],
  ])("%s は包まない", (_, source) => {
    expect(element(source)).toBe(source);
  });

  test("使った関数を読み込む", () => {
    const code = convert("const A = () => <p hidden={isOpen()}>{text()}</p>;");
    expect(code).toContain('import { computed } from "hono/jsx/signal";');
    expect(code).toContain('import { Dynamic } from "../lib/state";');
  });
});

describe("名前", () => {
  test.each([
    ["属性", '<p className="a" tabIndex={0} />', '<p class="a" tabindex={0} />'],
    ["広げて渡す属性", "<p {...{ tabIndex: 0 }} />", "<p {...{ tabindex: 0 }} />"],
    ["読み取り専用", "<input readOnly={props.readOnly} />", "<input readonly={props.readonly} />"],
    ["React だけの指定", "<p suppressHydrationWarning />", "<p  />"],
  ])("%s", (_, before, after) => {
    expect(element(before)).toBe(after);
  });

  // React の onFocus と onBlur は、中の要素のフォーカスでも呼ばれる
  test("onFocus と onBlur は、onFocusIn と onFocusOut にする", () => {
    expect(element("<div onFocus={a} onBlur={b} />")).toBe("<div onFocusIn={a} onFocusOut={b} />");
  });

  test.each(["input", "textarea"])("%s の onFocus と onBlur は、変えない", (tag) => {
    const source = `<${tag} onFocus={a} onBlur={b} />`;
    expect(element(source)).toBe(source);
  });
});

test("react の import を hono/jsx に変える", () => {
  expect(convert('import type { ReactNode } from "react";')).toBe(
    'import { useId } from "hono/jsx";\nimport type { ReactNode } from "../jsx";',
  );
});

test.each([
  ["書き換え方が決まっていない属性", "const A = () => <p onWheel={a} />;"],
  ["書き換え方が決まっていない hooks", 'import { useOptimistic } from "react";'],
  ["Hono で使えないパッケージ", 'import { flushSync } from "react-dom";'],
  ["状態を読む式の中の hooks", "const A = () => <p hidden={read(useName())} />;"],
  ["状態を読む、広げて渡す属性", "const A = () => <p {...attributes()} />;"],
])("%s は、行番号を付けて失敗する", (_, source) => {
  expect(() => convert(source)).toThrow(/^sample\.tsx:2 /);
});
