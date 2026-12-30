import { createElement } from "hono/jsx";
import { render } from "hono/jsx/dom";
import { signal } from "hono/jsx/signal";
export { useRef, useState } from "hono/jsx";
/** 使う側が値を持つときの、もう 1 つの方法。signal で持ち、.value を部品に渡す */
export const useSignal = (initial) => {
  const state = signal(initial);
  return [state.value, (value) => (state.value = value)];
};
/** 値をそのまま渡すときの状態。signal を読まずに渡すので、値が変わっても描き直されない */
export const useDirect = (initial) => {
  const state = signal(initial);
  return [state, (value) => void (state.value = value)];
};
/** 入力欄の最初の値。Hono には defaultValue がなく、value が最初の値になる */
export const initial = (value) => ({ value });
/** 複数行の入力欄の最初の値。value はサーバーの HTML で表示されないので、子として渡す */
export const initialText = (value) => ({ children: value });
export const readOnly = (value) => ({ readonly: value });
export const classes = (value) => ({ class: value });
export const mount = (Scene, element) => render(createElement(Scene, {}), element);
export const autoComplete = (value) => ({ autocomplete: value });
