// packages/react/src/lib/use-text-value.ts の Hono 用。React は自分で値を戻すので、手で書いている
import { composeRefs } from "@design-css/core/internal";
import { useLayoutEffect, useMemo, useRef } from "hono/jsx";
import { computed } from "hono/jsx/signal";
import { isSignal } from "zag-hono-jsx/signal";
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

/** <textarea> に表示する文字。HTML の解析でもブラウザの value でも改行は \n になるので、先にそろえる */
const toText = (value: unknown) => String(value ?? "").replace(/\r\n?/g, "\n");

/**
 * <textarea> の props。値を、サーバーでもブラウザでも中身の文字にする。
 * - Hono は、サーバーでは value を属性にするので、そのままでは JavaScript が動くまで空欄になる
 * - 片方だけで中身にすると、サーバーの HTML を引き継いで動き始めるときに、違いとして文字が消される
 * - ブラウザで value も渡すと、Hono が中身を置き換え、渡した中身と二重になる。そこで、変わった値はここで書く
 */
export function useTextareaProps<P extends object>(input: P): P {
  const { value, ref, ...props } = input as TextProps & {
    ref?: Parameters<typeof composeRefs>[number];
  };
  const control = useRef<HTMLTextAreaElement>(null);
  const controlRef = useMemo(() => composeRefs(control, ref), [ref]);
  const last = useRef(value);
  useLayoutEffect(() => {
    if (value === undefined) return;
    // 最初の値は中身の文字で表示される。ここで書くと、動き始める前に入力した文字が消える
    let isShown = last.current === value;
    last.current = value;
    const write = (next: unknown) => {
      const text = toText(next);
      // 同じ文字でも書くと、カーソルが動き、変換が途中で終わる
      if (!isShown && control.current && control.current.value !== text)
        control.current.value = text;
      isShown = false;
    };
    if (isSignal(value)) return value.subscribe(write);
    write(value);
  }, [value]);

  // value を外しても、Input と同じように、表示していた文字を残す
  const current = value === undefined ? last.current : value;
  // computed は hooks と同じく、いつも同じ数だけ呼ぶ
  const text = computed(() => toText(read(current)));
  if (current === undefined) return input;
  const children =
    typeof document === "undefined"
      ? // HTML では、<textarea> の直後の改行が 1 つ無視される
        text.value.replace(/^\n/, "\n\n")
      : isSignal(current)
        ? text
        : toText(current);
  return { ...props, ref: controlRef, children } as P;
}
