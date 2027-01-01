// packages/react/src/lib/use-text-value.ts の Hono 用。React は自分で値を戻すので、手で書いている
import { useLayoutEffect, useRef } from "hono/jsx";
import { read } from "./state";

type Control = HTMLInputElement | HTMLTextAreaElement;
type Handler<E> = ((event: E) => void) | undefined;
type TextProps = {
  value?: unknown;
  defaultValue?: unknown;
  onInput?: Handler<Event>;
  onChange?: Handler<Event>;
  onCompositionStart?: Handler<CompositionEvent>;
  onCompositionEnd?: Handler<CompositionEvent>;
};

/** React と同じ比べ方。数値の欄では、入力の途中の "1." や "1.0" を 1 に書き直さない */
const isSame = (control: Control, value: string | number) =>
  control.type === "number"
    ? Number(control.value) === Number(value) && (control.value === "") === (value === "")
    : control.value === String(value);

/**
 * 入力欄の props。使う側が変更を受け取っても値を変えなければ、入力した文字を元に戻す。
 * onInput か onChange がなければ、value を最初の値として扱い、戻さない。
 * 変更を受け取りながら値を部品に任せる場合は、defaultValue で最初の値を渡す
 */
export function useTextValue<P extends object>(input: P): P {
  const { defaultValue, ...props } = input as TextProps;
  const { value, onInput, onChange, onCompositionStart, onCompositionEnd } = props;
  const latest = useRef(value);
  const composing = useRef(false);
  useLayoutEffect(() => {
    latest.current = value;
  });
  // Hono に defaultValue はなく、value が最初の値になる
  if (value === undefined && defaultValue !== undefined)
    return { ...props, value: defaultValue } as P;
  if (!onInput && !onChange) return input;

  const sync = (control: Control) => {
    const current = read(latest.current);
    // 変換中に書き直すと、変換が途中で終わる
    if (composing.current) return;
    if (typeof current !== "string" && typeof current !== "number") return;
    if (!isSame(control, current)) control.value = String(current);
  };
  return {
    ...props,
    // Hono では、どちらも input のイベントで呼ばれる。両方が終わってから値を合わせるため、1 つにする
    onChange: undefined,
    onInput: (event: Event) => {
      const control = event.currentTarget as Control;
      onInput?.(event);
      onChange?.(event);
      // Hono は、描き直しをマイクロタスクで行う。使う側の変更が反映されてから比べる
      queueMicrotask(() => sync(control));
    },
    onCompositionStart: (event: CompositionEvent) => {
      composing.current = true;
      onCompositionStart?.(event);
    },
    onCompositionEnd: (event: CompositionEvent) => {
      const control = event.currentTarget as Control;
      composing.current = false;
      onCompositionEnd?.(event);
      // Firefox では、確定した文字の input がこのあとに届くので、それを待つ
      setTimeout(() => sync(control));
    },
  } as P;
}

/**
 * <textarea> の props。サーバーの HTML では、値を中身の文字にする。
 * Hono は value を属性にするので、そのままではブラウザで空欄になる
 */
export function textareaProps<P extends object>(input: P): P {
  if (typeof document !== "undefined") return input;
  const { value, ...props } = input as TextProps;
  const text = read(value);
  if (text === undefined || text === null) return input;
  // HTML では、<textarea> の直後の改行が 1 つ無視される
  return { ...props, children: String(text).replace(/^\n/, "\n\n") } as P;
}
