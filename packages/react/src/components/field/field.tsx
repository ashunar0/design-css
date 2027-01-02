"use client";

import { useContext, useId, type ComponentProps } from "react";
import { read, useAttribute, useComputed, type MaybeSignal } from "../../lib/state";
import { useTextareaProps, useTextValue } from "../../lib/use-text-value";
import {
  FieldContext,
  FieldsetDisabledContext,
  useFieldControlProps,
  useFieldReadOnly,
} from "../field-context/field-context";
import { useDescriptions, useRegisterPart } from "../field-context/use-descriptions";
import type { InputProps } from "../input";
import { withIcon } from "../input/with-icon";
import type { TextareaProps } from "../textarea";

// 見た目は field.css と input.css が当てる。ここは id の結び付けと属性だけ
type RootProps = Omit<ComponentProps<"div">, "id"> & {
  /** 入力欄の id。Label の for などもこれに合わせる。省略すると自動で付ける */
  id?: string;
  disabled?: MaybeSignal<boolean | undefined>;
  invalid?: MaybeSignal<boolean | undefined>;
  required?: MaybeSignal<boolean | undefined>;
  readOnly?: MaybeSignal<boolean | undefined>;
};

// 真偽の属性は、真なら空文字で付け、偽なら付けない
const flag = (value: boolean | undefined) => (value ? "" : undefined);

function Root({
  id,
  disabled: disabledProp,
  invalid: invalidProp,
  required: requiredProp,
  readOnly: readOnlyProp,
  ...props
}: RootProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const helperTextId = `${controlId}-helper-text`;
  const errorTextId = `${controlId}-error-text`;
  const fieldsetDisabled = useContext(FieldsetDisabledContext);
  const disabled = useComputed(() => fieldsetDisabled?.() || read(disabledProp));
  const invalid = useComputed(() => read(invalidProp));
  const required = useComputed(() => read(requiredProp));
  const readOnly = useComputed(() => read(readOnlyProp));
  const descriptions = useDescriptions({ invalid, helperTextId, errorTextId });
  return (
    <FieldContext.Provider
      value={{
        controlId,
        labelId: `${controlId}-label`,
        helperTextId,
        errorTextId,
        disabled,
        invalid,
        required,
        readOnly,
        ...descriptions,
      }}
    >
      <div
        data-disabled={flag(disabled())}
        data-invalid={flag(invalid())}
        data-readonly={flag(readOnly())}
        {...props}
        data-scope="field"
        data-part="root"
      />
    </FieldContext.Provider>
  );
}

type LabelProps = Omit<ComponentProps<"label">, "id"> & {
  /** 「任意」の印を付ける。必須の欄には付けない */
  optional?: boolean;
};

function Label({ optional, onClick, ...props }: LabelProps) {
  const field = useContext(FieldContext);
  const required = field?.required;
  useRegisterPart(field?.registerPart, "label", () => field?.labelId);
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- ラベルを押したときの、ブラウザの動作の調整
    <label
      data-optional={flag(optional && !required?.())}
      htmlFor={field?.controlId}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        // Select のように操作する要素が button だと、ラベルを押したときに button も押されて開いてしまう。
        // フォーカスだけを移す
        const control = event.currentTarget.control;
        if (event.defaultPrevented || !(control instanceof HTMLButtonElement)) return;
        event.preventDefault();
        control.focus();
      }}
      id={field?.labelId}
      data-scope="field"
      data-part="label"
    />
  );
}

/** Root が required のときだけ表示する。必須であることは入力欄の required で伝わるので、読み上げない */
function RequiredIndicator({ children = "必須", ...props }: ComponentProps<"span">) {
  const required = useContext(FieldContext)?.required;
  return (
    <>
      {required?.() ? (
        <span aria-hidden="true" {...props} data-scope="field" data-part="required-indicator">
          {children}
        </span>
      ) : null}
    </>
  );
}

function HelperText({ id: idProp, ...props }: ComponentProps<"span">) {
  const field = useContext(FieldContext);
  const id = idProp ?? field?.helperTextId;
  useRegisterPart(field?.registerPart, "helper", () => id);
  return <span {...props} id={id} data-scope="field" data-part="helper-text" />;
}

/**
 * Root が invalid のときだけ文を表示する。エラーがないときも置いておく。
 * Safari は、aria-live の要素を文と同時に足すと、読み上げない
 */
function ErrorText({ id: idProp, children, ...props }: ComponentProps<"span">) {
  const field = useContext(FieldContext);
  const id = idProp ?? field?.errorTextId;
  const invalid = field?.invalid;
  useRegisterPart(field?.registerPart, "error", () => (invalid?.() ? id : undefined));
  return (
    <span aria-live="polite" {...props} id={id} data-scope="field" data-part="error-text">
      {invalid?.() ? children : null}
    </span>
  );
}

/** Input と Textarea に共通の属性。部品に直接渡した値を Field の値より優先する */
function useTextControl<
  P extends {
    invalid?: MaybeSignal<boolean | undefined>;
    readOnly?: MaybeSignal<boolean | undefined>;
  },
>(props: P) {
  const readOnly = useFieldReadOnly(props.readOnly);
  const {
    invalid,
    "aria-invalid": ariaInvalid,
    ...rest
  } = useFieldControlProps(useTextValue(props));
  return {
    ...rest,
    "aria-invalid": useAttribute(() => (read(invalid) ? ("true" as const) : read(ariaInvalid))),
    readOnly: useAttribute(readOnly),
  };
}

// props も見た目も単体の Input と同じ
function Input({ size, flushed, icon, ...rest }: InputProps) {
  const input = (
    <input
      data-size={size}
      data-flushed={flag(flushed)}
      {...useTextControl(rest)}
      data-scope="field"
      data-part="input"
    />
  );
  return withIcon(input, icon, size);
}

// props も見た目も単体の Textarea と同じ
function Textarea({ size, ...rest }: TextareaProps) {
  return (
    <textarea
      data-size={size}
      {...useTextareaProps(useTextControl(rest))}
      data-scope="field"
      data-part="textarea"
    />
  );
}

export const Field = {
  Root,
  Label,
  RequiredIndicator,
  HelperText,
  ErrorText,
  Input,
  Textarea,
};
