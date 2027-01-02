"use client";

import {
  useRef,
  type ChangeEvent,
  type ComponentProps,
  type CompositionEvent,
  type KeyboardEvent,
} from "react";
import { isComposing } from "@design-css/core/functions";
import { addTags, describeAdded, hasSeparator } from "@design-css/core/internal";
import {
  read,
  useAttribute,
  useComputed,
  useComputedList,
  useControllable,
  useValue,
  type MaybeSignal,
} from "../../lib/state";
import { useCustomValidity } from "../../lib/use-custom-validity";
import { useFormReset } from "../../lib/use-form-reset";
import { useTextValue } from "../../lib/use-text-value";
import { useFieldControlProps, useFieldReadOnly } from "../field-context";
import type { InputSize } from "../input";
import { Tag } from "../tag";
import { VisuallyHidden } from "../visually-hidden";

// 枠の見た目は input.css、Tag は tag.css、並べ方は tags-input.css
export type TagsInputProps = Omit<
  ComponentProps<"input">,
  "size" | "type" | "value" | "defaultValue" | "onChange" | "max" | "min" | "step"
> & {
  value?: MaybeSignal<string[] | undefined>;
  defaultValue?: string[];
  onValueChange?: (details: { value: string[] }) => void;
  /** 追加できる数。超えた分は入力欄に残し、エラーにする */
  max?: number;
  size?: InputSize;
  invalid?: MaybeSignal<boolean | undefined>;
};

/** 文字を入力して、タグとして追加する。候補から選択する場合は Combobox を使う */
export function TagsInput({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  max,
  size,
  name,
  placeholder,
  ref,
  onKeyDown,
  onBlur,
  onPaste,
  onCompositionEnd,
  ...inputProps
}: TagsInputProps) {
  const {
    invalid,
    required,
    "aria-invalid": ariaInvalid,
    ...props
  } = useFieldControlProps({ ...inputProps });
  const readOnly = useFieldReadOnly(props.readOnly);
  const isInvalid = () => read(invalid) || String(read(ariaInvalid)) === "true";
  const isDisabled = useComputed(() => !!read(props.disabled));
  const canRemove = useComputed(() => !isDisabled() && !readOnly());

  const [values, setValues] = useControllable(valueProp, defaultValue, (next) =>
    onValueChange?.({ value: next }),
  );
  const tags = useComputedList(() => values());
  const isEmpty = useComputed(() => values().length === 0);
  const [draft, setDraft] = useValue("");
  /** 追加と削除の結果。画面では見てわかるので、読み上げにだけ使う */
  const [status, setStatus] = useValue("");
  const [isOver, setOver] = useValue(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const type = (text: string) => {
    setDraft(text);
    setOver(false);
  };
  /** 入力した文字をタグにする。上限を超えた分は、入力欄に残す */
  const commit = (text: string) => {
    const result = addTags(values(), text, max);
    if (result.added.length > 0) setValues(result.values);
    setDraft(result.rest.join(","));
    setOver(result.rest.length > 0);
    const message = describeAdded(result);
    if (message) setStatus(message);
  };
  const remove = (tag: string) => {
    setValues(values().filter((other) => other !== tag));
    setOver(false);
    setStatus(`「${tag}」を外しました。`);
  };
  useCustomValidity(
    () => inputRef.current,
    () => (isOver() ? `追加できるのは ${max} 件までです。` : ""),
  );

  const [initialValue] = useValue(() => values());
  useFormReset(
    () => inputRef.current,
    () => {
      type("");
      setValues(initialValue());
    },
  );

  const text = useTextValue({
    value: useAttribute(draft),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { value } = event.currentTarget;
      // 変換中に値を変えると、変換が途中で終わる
      const composing = (event.nativeEvent as InputEvent).isComposing;
      if (!composing && hasSeparator(value)) commit(value);
      else type(value);
    },
    onCompositionEnd: (event: CompositionEvent<HTMLInputElement>) => {
      onCompositionEnd?.(event);
      const { value } = event.currentTarget;
      if (hasSeparator(value)) commit(value);
    },
  });
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- マウスで余白を押したときの補助。キーボードでは入力欄に直接移れる
    <div
      data-size={size}
      data-invalid={isInvalid() ? "" : undefined}
      data-disabled={isDisabled() ? "" : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) inputRef.current?.focus();
      }}
      data-scope="tags-input"
      data-part="control"
    >
      {tags().map((tag) => (
        <Tag.Root key={tag}>
          {tag}
          {canRemove() && (
            <Tag.Remove
              aria-label={`「${tag}」を外す`}
              onClick={() => {
                remove(tag);
                // 押したボタンがなくなるので、入力欄にフォーカスを移す
                inputRef.current?.focus();
              }}
            />
          )}
        </Tag.Root>
      ))}
      <input
        autoComplete="off"
        {...props}
        {...text}
        type="text"
        // タグがあれば、入力欄が空でも送信できる
        required={!!read(required) && isEmpty()}
        placeholder={isEmpty() ? read(placeholder) : undefined}
        readOnly={readOnly()}
        aria-invalid={read(invalid) ? "true" : read(ariaInvalid)}
        ref={(node) => {
          inputRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || isComposing(event) || readOnly()) return;
          if (event.key === "Enter" && draft().trim()) {
            // 追加するだけにして、フォームは送信しない
            event.preventDefault();
            commit(draft());
          }
          // 押し続けて文字を消したときに、タグまで消さない
          if (event.key === "Backspace" && !draft() && !event.repeat) {
            const tag = values().at(-1);
            if (tag !== undefined) remove(tag);
          }
        }}
        onPaste={(event) => {
          onPaste?.(event);
          const pasted = event.clipboardData?.getData("text") ?? "";
          if (event.defaultPrevented || readOnly() || !hasSeparator(pasted)) return;
          // 入力欄に貼り付けると改行が消えるので、その前に分ける
          event.preventDefault();
          const { value, selectionStart, selectionEnd } = event.currentTarget;
          commit(value.slice(0, selectionStart ?? 0) + pasted + value.slice(selectionEnd ?? 0));
        }}
        onBlur={(event) => {
          onBlur?.(event);
          if (draft() && !readOnly()) commit(draft());
        }}
        data-scope="tags-input"
        data-part="input"
      />
      <HiddenInputs name={name} form={props.form} values={tags} disabled={isDisabled} />
      <VisuallyHidden role="status">{status()}</VisuallyHidden>
    </div>
  );
}

/** フォームで送信する値。同じ名前で、タグの数だけ送信する */
function HiddenInputs({
  name,
  form,
  values,
  disabled,
}: {
  name: ComponentProps<"input">["name"];
  form: ComponentProps<"input">["form"];
  values: () => readonly string[];
  disabled: () => boolean;
}) {
  const sent = useComputedList(() => (read(name) ? values() : []));
  return (
    <>
      {sent().map((value) => (
        <input
          key={value}
          type="hidden"
          name={name}
          form={form}
          value={value}
          disabled={disabled()}
        />
      ))}
    </>
  );
}
