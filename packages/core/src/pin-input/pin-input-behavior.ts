// PinInput の選択範囲の操作。1 つの input を、1 文字ずつのマスに見せる。
// 文字のあるマスにいるときは 1 文字を選択しておき、入力すると置き換わるようにする

export type PinInputType = "numeric" | "alphanumeric";

const REJECTED: Record<PinInputType, RegExp> = {
  numeric: /[^0-9]/g,
  alphanumeric: /[^0-9a-z]/gi,
};

type PinOptions = { type: PinInputType; length: number };

/** 受け付ける文字だけを、桁数まで残す。全角の英数字は半角にする */
export const sanitizePin = (text: string, { type, length }: PinOptions) =>
  text.normalize("NFKC").replace(REJECTED[type], "").slice(0, length);

/** index のマスに移る。文字のあるマスの次までしか進めない */
function selectCell(input: HTMLInputElement, index: number, length: number) {
  const start = Math.max(0, Math.min(index, input.value.length, length - 1));
  input.setSelectionRange(start, Math.min(start + 1, input.value.length));
}

/** カーソルが文字の間にあれば、その右の 1 文字を選択する。すべて埋まっていれば、最後の 1 文字にする */
function normalizeSelection(input: HTMLInputElement, length: number) {
  const { selectionStart: start, selectionEnd: end, value } = input;
  if (start === null || start !== end) return;
  if (start < value.length || value.length === length) selectCell(input, start, length);
}

/** 値が画面に反映されたあとで呼ぶ。途中の文字を Backspace で消したら、1 つ前のマスに移る */
export function afterPinInput(event: Event, input: HTMLInputElement, length: number) {
  const start = input.selectionStart ?? 0;
  if ((event as InputEvent).inputType === "deleteContentBackward" && start < input.value.length)
    selectCell(input, start - 1, length);
  else normalizeSelection(input, length);
}

/**
 * 矢印キー、マウス、貼り付けで、1 マスずつ操作できるようにする
 * @param onSelect 選択範囲が変わるたびに呼ぶ
 * @returns 登録を外す関数
 */
export function watchPinInput(
  input: HTMLInputElement,
  options: PinOptions & { onSelect: (start: number, end: number) => void },
) {
  const { length, onSelect } = options;
  let composing = false;
  const notify = () => onSelect(input.selectionStart ?? 0, input.selectionEnd ?? 0);
  const controller = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(
    type: K,
    run: (event: HTMLElementEventMap[K]) => void,
  ) =>
    input.addEventListener(
      type,
      (event) => {
        if (!event.defaultPrevented) run(event);
        notify();
      },
      { signal: controller.signal },
    );

  on("compositionstart", () => (composing = true));
  on("compositionend", () => (composing = false));
  on("beforeinput", (event) => {
    const { data, inputType } = event as InputEvent;
    // 受け付けない文字で、選択中の文字を消さないようにする。Enter（改行）は、フォームの送信のために通す
    if (composing || !data || inputType === "insertFromPaste" || /[\r\n]/.test(data)) return;
    if (!sanitizePin(data, options)) event.preventDefault();
  });
  on("keydown", (event) => {
    if (event.isComposing || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey)
      return;
    const current = input.selectionStart ?? 0;
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: length }[
      event.key
    ];
    if (next === undefined) return;
    event.preventDefault();
    selectCell(input, next, length);
  });
  // Tab で移ると全体が選択され、続きを入力すると消えてしまうので、次に入力するマスに移す。
  // Safari は focus のあとで全体を選択するので、キーを離したときにもう一度移す
  on("focus", () => selectCell(input, length, length));
  on("keyup", (event) => {
    if (event.key === "Tab") selectCell(input, length, length);
  });
  // 入力欄の文字は見えないので、ブラウザが決めるカーソルの位置は使えない。押した位置のマスに移る
  on("mousedown", (event) => {
    if (event.button !== 0 || composing || input.disabled) return;
    const cells = [...input.parentElement!.querySelectorAll('[data-part="cell"]')];
    const index = cells.findIndex((cell) => event.clientX <= cell.getBoundingClientRect().right);
    event.preventDefault();
    input.focus();
    selectCell(input, index < 0 ? length : index, length);
  });
  // 貼り付ける文字数だけ、先に選択して置き換えさせる。全桁あれば、どのマスにいても最初から入れる
  on("paste", (event) => {
    const pasted = sanitizePin(event.clipboardData?.getData("text") ?? "", options).length;
    if (!pasted) return event.preventDefault();
    const start = pasted === length ? 0 : (input.selectionStart ?? 0);
    input.setSelectionRange(start, Math.max(start + pasted, input.selectionEnd ?? 0));
  });
  on("select", () => {
    if (!composing) normalizeSelection(input, length);
  });
  return () => controller.abort();
}
