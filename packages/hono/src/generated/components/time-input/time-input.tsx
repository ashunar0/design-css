/** @jsxImportSource hono/jsx */
// packages/react/src/components/time-input/time-input.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { useRef } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { isComposing } from "@design-css/core/functions";
import { checkTime, isIsoTime, parseTime } from "@design-css/core/internal";
import { read, useControllable, useValue, useWatch, type MaybeSignal } from "../../../lib/state";
import { useCustomValidity } from "../../lib/use-custom-validity";
import { useFormReset } from "../../../lib/use-form-reset";
import { useFieldControlProps, useFieldReadOnly } from "../field-context";
import type { InputSize } from "../input";

// 枠の見た目は input.css、中は time-input.css。
// type="time" は使わない。ブラウザの言語によって「午前 9:30」や「9:30 AM」になり、DatePicker と表示がそろわないため
export type TimeInputProps = Omit<
  ComponentProps<"input">,
  "size" | "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  /** "09:30" の形。未入力は "" */
  value?: MaybeSignal<string | undefined>;
  defaultValue?: string;
  /** 欄を離れるか Enter を押して、時刻が決まったときに呼ぶ。min と max の外の値も渡す */
  onValueChange?: (details: { value: string }) => void;
  /** 入力できる最初の時刻。"09:00" の形 */
  min?: MaybeSignal<string | undefined>;
  /** 入力できる最後の時刻 */
  max?: MaybeSignal<string | undefined>;
  size?: InputSize;
  invalid?: MaybeSignal<boolean | undefined>;
};

/** 時刻を入力する欄。「930」や「9時半」と入力しても、欄を離れたときに「09:30」になる */
export function TimeInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  min,
  max,
  size,
  name,
  ref,
  onKeyDown,
  onBlur,
  ...inputProps
}: TimeInputProps) {
  const {
    invalid,
    "aria-invalid": ariaInvalid,
    ...props
  } = useFieldControlProps({ ...inputProps });
  const readonly = useFieldReadOnly(props.readonly);
  const isInvalid = () => read(invalid) || String(read(ariaInvalid)) === "true";

  const [value, setValue] = useControllable(valueProp, defaultValue, (next) =>
    onValueChange?.({ value: next }),
  );
  /** 入力中の文字。欄を離れるまで、書き換えずに表示する */
  const [draft, setDraft] = useValue<string | null>(null);
  // 使う側が値を変えたら、入力中の文字を消す
  useWatch(value, () => setDraft(null));

  /** 入力中の文字を時刻にしたもの。解釈できなければ undefined */
  const typed = () => {
    const text = draft();
    if (text === null) return value();
    return text.trim() ? parseTime(text) : "";
  };
  /** 入力を終える。解釈できない文字は、DatePicker と同じく元の値に戻す */
  const commit = () => {
    const next = typed();
    setDraft(null);
    if (next !== undefined) setValue(next);
  };

  const inputRef = useRef<HTMLInputElement | null>(null);
  // 欄を離れずに送信したときに、解釈できない文字を無視して、前の値を送信させない
  const message = () => {
    const time = typed();
    return time === undefined
      ? "時刻を入力してください。"
      : checkTime(time, { min: read(min), max: read(max) });
  };
  useCustomValidity(() => inputRef.current, message);

  const [initialValue] = useValue(() => value());
  useFormReset(
    () => inputRef.current,
    () => {
      setDraft(null);
      setValue(initialValue());
    },
  );

  // 下の {} の中に直接書くと、Hono 版では、値が変わるたびに要素を描き直す
  const hiddenInput = read(name) && (
    <input
      type="hidden"
      name={name}
      form={props.form}
      value={computed(() => typed() ?? value())}
      disabled={computed(() => read(props.disabled))}
    />
  );
  return (
    <div
      data-size={size}
      data-invalid={computed(() => isInvalid() ? "" : undefined)}
      data-disabled={computed(() => read(props.disabled) ? "" : undefined)}
      data-scope="time-input"
      data-part="control"
    >
      <input
        // : がない数字のキーボードでも、0930 と入力できる
        inputmode="numeric"
        autocomplete="off"
        autocorrect="off"
        {...({ spellcheck: "false" } as object)}
        placeholder="時:分"
        {...props}
        readonly={computed(() => readonly())}
        aria-invalid={computed(() => read(invalid) ? "true" : read(ariaInvalid))}
        type="text"
        ref={(node: HTMLElementTagNameMap["input"] | null) => {
          inputRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        value={computed(() => draft() ?? (isIsoTime(value()) ? value() : ""))}
        onChange={(event) => setDraft((event.currentTarget as HTMLElementTagNameMap["input"]).value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key !== "Enter" || isComposing(event) || event.defaultPrevented) return;
          // 入力を確定するだけにして、フォームは送信しない。もう一度押すと送信する
          if (!draft()) return;
          event.preventDefault();
          commit();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          commit();
        }}
        data-scope="time-input"
        data-part="input"
      />
      {hiddenInput}
    </div>
  );
}
