import { createElement } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { useState } from "react";
export { useRef, useState } from "react";
/** 使う側が値を持つときの、もう 1 つの方法。React では useState と同じ */
export const useSignal = useState;
/** 値をそのまま渡すときの状態。React では useState と同じ */
export const useDirect = useState;
/** 入力欄の最初の値 */
export const initial = (value) => ({ defaultValue: value });
/** 複数行の入力欄の最初の値 */
export const initialText = initial;
export const readOnly = (value) => ({ readOnly: value });
export const classes = (value) => ({ className: value });
export const mount = (Scene, element) =>
  element.hasChildNodes()
    ? hydrateRoot(element, createElement(Scene))
    : createRoot(element).render(createElement(Scene));
export const autoComplete = (value) => ({ autoComplete: value });
