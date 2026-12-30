import { mergeProps as mergeZagProps } from "@zag-js/core";
import { read } from "./signal";

type Props = Record<string, unknown>;

// 2 つの値をつなげる属性。signal のままだと、つなげられない
const JOINED = ["class", "className", "style", "data-ownedby"];

function readJoined(props: Props | undefined) {
  if (!props) return props;
  let result = props;
  for (const name of JOINED) {
    if (!(name in props)) continue;
    const value = read(props[name]);
    if (value !== props[name]) result = { ...result, [name]: value };
  }
  return result;
}

/** 属性を合わせる。イベントは、後ろに書いたものから順に全部を呼び、class と style はつなげる。ほかは後ろを優先する */
export const mergeProps = (...sources: (object | undefined)[]): Props =>
  mergeZagProps(...sources.map((props) => readJoined(props as Props | undefined)));
