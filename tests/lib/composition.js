// 日本語の変換。pressLikeSafari 以外は Chromium だけで動く。入力欄にフォーカスを置いてから呼ぶ
import { cdp } from "vitest/browser";

/** 変換中の文字を text にする。空の文字を渡すと、変換を取り消す */
export const compose = (text) =>
  cdp().send("Input.imeSetComposition", {
    text,
    selectionStart: text.length,
    selectionEnd: text.length,
  });

/** 変換を text で確定する。キーのイベントは送らない */
export const confirm = (text) => cdp().send("Input.insertText", { text });

const key = (type, code) =>
  cdp().send("Input.dispatchKeyEvent", { type, key: "Process", code, windowsVirtualKeyCode: 229 });

/**
 * 変換中にキーを押して離す。Chromium と同じく、key は "Process"、keyCode は 229、isComposing は true になる。
 * 変換はそのまま続くので、確定する場合は during に () => confirm(text) を渡す
 * @param code "Enter" や "Escape"
 */
export async function pressWhileComposing(code, during) {
  await key("rawKeyDown", code);
  await during?.();
  await key("keyUp", code);
}

/** Safari で変換を確定・取り消したときのキー。isComposing は false で、keyCode だけが 229 になる。どのブラウザでも動く */
export function pressLikeSafari(element, name = "Enter") {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  Object.defineProperty(event, "keyCode", { value: 229 });
  element.dispatchEvent(event);
}
