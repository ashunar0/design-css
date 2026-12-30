import { createNormalizer } from "@zag-js/types";
import type { JSX } from "hono/jsx";

// Hono の型は、どんな要素の名前も受ける。そのままだと normalizeProps.element の引数の型が決まらないので、決まった名前だけにする
type Elements = {
  [K in keyof JSX.IntrinsicElements as string extends K ? never : K]: JSX.IntrinsicElements[K];
};
type SvgName = "svg" | "path" | "circle" | "rect";

/** connect が返す属性の型。select.Api<PropTypes> のように使う */
export type PropTypes = Elements & {
  // Hono の型には、svg の要素がない
  [K in SvgName | "element"]: JSX.HTMLAttributes;
} & { style: JSX.CSSProperties };

// Hono で名前か意味が違う属性。Zag.js は React の名前で返す。
// React の onFocus と onBlur は、中の要素のフォーカスも受け取る。onChange は、Hono が input イベントにつなぐ
const NAMES: Record<string, string> = {
  className: "class",
  htmlFor: "for",
  tabIndex: "tabindex",
  readOnly: "readonly",
  autoComplete: "autocomplete",
  defaultValue: "value",
  defaultChecked: "checked",
  onFocus: "onFocusIn",
  onBlur: "onFocusOut",
};

const toValue = (name: string, value: unknown) => {
  if (typeof value !== "boolean") return value;
  // 真偽の値のままだと、ブラウザで "" か属性なしになる
  if (name.startsWith("aria-")) return String(value);
  return value || undefined;
};

/** connect の第 2 引数。属性の名前と値を、Hono 用に替える */
export const normalizeProps = createNormalizer<PropTypes>((props) => {
  const result: Record<string, unknown> = {};
  for (const name in props) result[NAMES[name] ?? name] = toValue(name, props[name]);
  return result;
});
