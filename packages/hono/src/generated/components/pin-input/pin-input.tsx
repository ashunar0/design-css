/** @jsxImportSource hono/jsx */
// packages/react/src/components/pin-input/pin-input.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { useLayoutEffect, useRef } from "hono/jsx";
import type { ChangeEvent, ComponentProps, CompositionEvent } from "../../../jsx";
import {
  afterPinInput,
  sanitizePin,
  watchPinInput,
  type PinInputType,
} from "@design-css/core/internal";
import {
  read,
  useAttribute,
  useComputed,
  useControllable,
  useValue,
  type MaybeSignal,
} from "../../../lib/state";
import { useCustomValidity } from "../../lib/use-custom-validity";
import { useFormReset } from "../../../lib/use-form-reset";
import { useTextValue } from "../../../lib/use-text-value";
import { useFieldControlProps, useFieldReadOnly } from "../field-context";
import type { InputSize } from "../input";

// 入力欄は 1 つだけ。透明にしてマスの上に重ね、入力した文字はマスに描く。
// 1 桁ずつ入力欄を分けると、SMS の自動入力と貼り付けが一部のブラウザで 1 桁目にしか入らず、読み上げも桁ごとに分かれる
export type PinInputProps = Omit<
  ComponentProps<"input">,
  | "size"
  | "type"
  | "value"
  | "defaultValue"
  | "onChange"
  | "minLength"
  | "maxLength"
  | "placeholder"
> & {
  /** 桁数。標準は 6 */
  length?: number;
  value?: MaybeSignal<string | undefined>;
  defaultValue?: string;
  onValueChange?: (details: { value: string }) => void;
  /** すべての桁を入力したときに呼ぶ */
  onValueComplete?: (details: { value: string }) => void;
  /** 受け付ける文字。標準の numeric は数字だけ、alphanumeric は英数字 */
  type?: PinInputType;
  /** 入力した文字を ● で表示する */
  mask?: boolean;
  size?: InputSize;
  invalid?: MaybeSignal<boolean | undefined>;
};

function Cell({
  index,
  text,
  mask,
  isActive,
}: {
  index: number;
  text: () => string;
  mask: boolean;
  isActive: (index: number) => boolean;
}) {
  const char = () => text()[index] ?? "";
  const isSelected = () => isActive(index);
  return (
    <span
      data-active={computed(() => isSelected() ? "" : undefined)}
      data-filled={computed(() => char() ? "" : undefined)}
      data-scope="pin-input"
      data-part="cell"
    >
      <Dynamic>{() => mask && char() ? "●" : char()}</Dynamic>
    </span>
  );
}

/** SMS やメールで届いた認証コードを入力する欄 */
export function PinInput({
  length = 6,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onValueComplete,
  type = "numeric",
  mask = false,
  size,
  ref,
  onCompositionEnd,
  class: className,
  style,
  ...inputProps
}: PinInputProps) {
  const {
    invalid,
    "aria-invalid": ariaInvalid,
    ...props
  } = useFieldControlProps({ ...inputProps });
  const readonly = useFieldReadOnly(props.readonly);
  const isInvalid = () => read(invalid) || String(read(ariaInvalid)) === "true";

  const [value, setValue] = useControllable(valueProp, defaultValue, (next) => {
    onValueChange?.({ value: next });
    if (next.length === length) onValueComplete?.({ value: next });
  });
  /** 変換中の文字。確定するまで値に入れない */
  const [draft, setDraft] = useValue<string | null>(null);
  const text = useComputed(() => draft() ?? value());
  const [selection, setSelection] = useValue("0,0");
  const isActive = (index: number) => {
    const [start = 0, end = 0] = selection().split(",").map(Number);
    // 使う側が値を短くしても、選択範囲は次に操作するまで古いまま残る
    const first = Math.min(start, text().length, length - 1);
    return index >= first && index < Math.max(end, first + 1);
  };

  const inputRef = useRef<HTMLInputElement | null>(null);
  useLayoutEffect(
    () =>
      watchPinInput(inputRef.current!, {
        type,
        length,
        onSelect: (start, end) => setSelection(`${start},${end}`),
      }),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- 値を変える関数は、描くたびに変わっても同じ動作をする
    [type, length],
  );
  const message = () =>
    value() && value().length < length ? `${length} 桁で入力してください。` : "";
  useCustomValidity(() => inputRef.current, message);

  const [initialValue] = useValue(() => value());
  useFormReset(
    () => inputRef.current,
    () => {
      setDraft(null);
      const next = initialValue();
      if (next !== value()) setValue(next);
    },
  );

  const options = { type, length };
  const control = useTextValue({
    value: useAttribute(text),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const input = (event.currentTarget as HTMLInputElement);
      const native = event as InputEvent;
      const next = sanitizePin(input.value, options);
      // 変換中に値を書き換えると、変換が途中で終わる。受け付ける文字だけなら、確定を待たずに入れる
      // （Android は、数字でも変換中になる）
      if (native.isComposing && next !== input.value) return setDraft(input.value);
      setDraft(null);
      setValue(next);
      if (!native.isComposing) afterPinInput(native, input, length);
      setSelection(`${input.selectionStart},${input.selectionEnd}`);
    },
    onCompositionEnd: (event: CompositionEvent<HTMLInputElement>) => {
      onCompositionEnd?.(event);
      setDraft(null);
      setValue(sanitizePin((event.currentTarget as HTMLInputElement).value, options));
    },
  });
  return (
    <div
      class={className}
      style={style}
      data-size={size}
      data-invalid={computed(() => isInvalid() ? "" : undefined)}
      data-scope="pin-input"
      data-part="control"
    >
      <input
        inputmode={type === "numeric" ? "numeric" : "text"}
        // SMS で届いたコードを、キーボードの上に候補として表示させる
        autocomplete="one-time-code"
        autocapitalize="off"
        autocorrect="off"
        {...({ spellcheck: "false" } as object)}
        {...props}
        {...control}
        type={mask ? "password" : "text"}
        readonly={computed(() => readonly())}
        aria-invalid={computed(() => read(invalid) ? "true" : read(ariaInvalid))}
        ref={(node: HTMLElementTagNameMap["input"] | null) => {
          inputRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        data-scope="pin-input"
        data-part="input"
      />
      <span aria-hidden="true" data-scope="pin-input" data-part="cells">
        {Array.from({ length }, (_, index) => (
          <Cell key={index} index={index} text={text} mask={mask} isActive={isActive} />
        ))}
      </span>
    </div>
  );
}
