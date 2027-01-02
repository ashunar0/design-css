/** @jsxImportSource hono/jsx */
// packages/react/src/components/number-input/number-input.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { useId, useRef } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { isComposing } from "@design-css/core/functions";
import { read, useControllable, useValue, useWatch, type MaybeSignal } from "../../../lib/state";
import { useCustomValidity } from "../../lib/use-custom-validity";
import { useFormReset } from "../../../lib/use-form-reset";
import { useFieldControlProps, useFieldReadOnly } from "../field-context";
import type { InputSize } from "../input";
import {
  checkNumber,
  formatNumber,
  parseNumber,
  type NumberLimits,
} from "@design-css/core/internal";

// 枠の見た目は input.css、中の並びは number-input.css。
// type="number" は使わない。桁区切りを表示できず、ホイールで値が変わり、Firefox では "1,234" を貼ると空になる

/** 入力中の文字。欄を離れるまで、書き換えずに表示する */
type Draft = {
  text: string;
  /** この文字を入力したあとの値。違う値になったら、使う側が変えたとわかる */
  value: string;
  /** 入力を始める前の値。読めない文字のまま欄を離れたら、ここに戻す */
  start: string;
  /** 数として読めない。日本語入力の変換中も含む */
  unread: boolean;
};

export type NumberInputProps = Omit<
  ComponentProps<"input">,
  "size" | "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> &
  Omit<NumberLimits, "min" | "max"> & {
    min?: MaybeSignal<NumberLimits["min"]>;
    max?: MaybeSignal<NumberLimits["max"]>;
    /** 桁区切りのない数の文字列。未入力は ""。例: "1234567" */
    value?: MaybeSignal<string | undefined>;
    defaultValue?: string;
    /** 数として読める間は、入力のたびに呼ぶ。min と max の外の値も渡す */
    onValueChange?: (details: { value: string }) => void;
    /** 「円」「%」など。枠の内側の右に表示し、読み上げでは説明として伝える */
    unit?: string;
    /** 入力できる小数の桁数。標準は 0（整数だけ） */
    fractionDigits?: number;
    /** マイナスの値を入力できるようにする */
    allowNegative?: boolean;
    size?: InputSize;
    invalid?: MaybeSignal<boolean | undefined>;
  };

/** 金額や数量を入力する欄。欄を離れたときに桁区切りを付ける */
export function NumberInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  unit,
  min,
  max,
  fractionDigits,
  allowNegative,
  size,
  name,
  ref,
  onKeyDown,
  onBlur,
  onCompositionEnd,
  ...inputProps
}: NumberInputProps) {
  const unitId = useId();
  const {
    invalid,
    "aria-invalid": ariaInvalid,
    ...props
  } = useFieldControlProps({
    ...inputProps,
    "aria-describedby":
      [unit && unitId, inputProps["aria-describedby"]].filter(Boolean).join(" ") || undefined,
  });
  const readonly = useFieldReadOnly(props.readonly);
  const isInvalid = () => read(invalid) || String(read(ariaInvalid)) === "true";

  const [value, setValue] = useControllable(valueProp, defaultValue, (next) =>
    onValueChange?.({ value: next }),
  );
  const [draft, setDraft] = useValue<Draft | null>(null);
  // 使う側が値を変えたら、入力中の文字を消す
  useWatch(value, (current) => {
    if (draft() && draft()?.value !== current) setDraft(null);
  });

  const input = (text: string, composing: boolean) => {
    const parsed = text.trim() ? parseNumber(text, { unit, allowNegative }) : "";
    const unread = composing || parsed === undefined;
    const next = unread ? value() : parsed;
    setDraft({ text, value: next, start: draft()?.start ?? value(), unread });
    setValue(next);
  };
  /** 入力を終える。読めない文字は、入力を始める前の値に戻す */
  const commit = () => {
    const last = draft();
    if (!last) return;
    setDraft(null);
    if (last.unread) setValue(last.start);
  };

  const inputRef = useRef<HTMLInputElement | null>(null);
  // 読めない文字が残っている間に、その前に読めた値を送信させない
  const message = () =>
    draft()?.unread
      ? "数字を入力してください。"
      : checkNumber(value(), {
          min: read(min),
          max: read(max),
          allowNegative,
          fractionDigits,
        });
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
      value={computed(() => value())}
      disabled={computed(() => read(props.disabled))}
    />
  );
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- マウスで単位を押したときの補助。キーボードでは入力欄に直接移れる
    <div
      data-size={size}
      data-invalid={computed(() => isInvalid() ? "" : undefined)}
      data-disabled={computed(() => read(props.disabled) ? "" : undefined)}
      onClick={(event) => {
        // 単位を押しても、入力を始められるようにする
        if (event.target !== inputRef.current) inputRef.current?.focus();
      }}
      data-scope="number-input"
      data-part="control"
    >
      <input
        // iOS の数字のキーボードには、マイナスがない
        inputmode={allowNegative ? undefined : fractionDigits ? "decimal" : "numeric"}
        autocomplete="off"
        autocorrect="off"
        {...({ spellcheck: "false" } as object)}
        {...props}
        readonly={computed(() => readonly())}
        aria-invalid={computed(() => read(invalid) ? "true" : read(ariaInvalid))}
        type="text"
        ref={(node: HTMLElementTagNameMap["input"] | null) => {
          inputRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        value={computed(() => draft()?.text ?? formatNumber(value()))}
        onChange={(event) =>
          input((event.currentTarget as HTMLElementTagNameMap["input"]).value, (event as InputEvent).isComposing)
        }
        onCompositionEnd={(event) => {
          onCompositionEnd?.(event);
          input((event.currentTarget as HTMLElementTagNameMap["input"]).value, false);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.key !== "Enter" || isComposing(event)) return;
          // 読めない文字は、元の値に戻すだけにして、フォームは送信しない
          if (draft()?.unread) event.preventDefault();
          commit();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          commit();
        }}
        data-scope="number-input"
        data-part="input"
      />
      {unit && (
        <span id={unitId} data-scope="number-input" data-part="unit">
          {unit}
        </span>
      )}
      {hiddenInput}
    </div>
  );
}
