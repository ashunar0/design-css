import { isComposing } from "./is-composing";

const isApple = () => /^(Mac|iPhone|iPad)/.test(navigator.platform);

/** 文字を入力する要素か。チェックボックスやボタンは含めない */
const isTyping = (target: EventTarget | undefined) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.matches(
      'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"], [type="range"], [type="color"], [type="file"], [type="image"])',
    ));

/** 押したキーの名前。日本語入力がオンだと、key が「の」などになることがあるので、キーの位置から調べる */
const nameOf = ({ key, code }: KeyboardEvent) =>
  (/^[^\x20-\x7e]$/.test(key) ? code.replace(/^(Key|Digit)/, "") : key).toLowerCase();

/**
 * キーを押したら run を実行する。返り値の関数で解除する。
 * mod のないキーは、文字の入力欄の中では実行しない。押し続けても 1 回だけ実行する
 * @param keys "mod+k"、"mod+shift+p"、"/" など。mod は、Mac では ⌘、ほかでは Ctrl
 */
export function onHotkey(keys: string, run: (event: KeyboardEvent) => void) {
  const parts = keys.toLowerCase().split("+");
  const name = parts.pop();
  const unknown = parts.find((part) => part !== "mod" && part !== "shift");
  if (!name || unknown)
    throw new Error(`onHotkey の "${keys}" は使えない。書き方は "mod+k"、"mod+shift+p"、"/"`);
  const needsMod = parts.includes("mod");
  const needsShift = parts.includes("shift");

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || isComposing(event)) return;
    if (nameOf(event) !== name || event.altKey) return;
    // Mac の Ctrl+K などは、入力欄で文字を削除するキーなので、⌘ と区別する
    const [mod, other] = isApple()
      ? [event.metaKey, event.ctrlKey]
      : [event.ctrlKey, event.metaKey];
    if (mod !== needsMod || other) return;
    // 「?」のように Shift を押さないと入力できない記号は、Shift を書かなくてよい
    const isSymbol = /^[^a-z0-9]$/.test(name);
    if (event.shiftKey !== needsShift && !(isSymbol && !needsShift)) return;
    if (!needsMod && isTyping(event.composedPath()[0])) return;
    // 押し続けている間も、ブラウザに割り当てられた動作は止める
    event.preventDefault();
    if (!event.repeat) run(event);
  };
  addEventListener("keydown", onKeyDown);
  return () => removeEventListener("keydown", onKeyDown);
}
