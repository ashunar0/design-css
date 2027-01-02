/** @jsxImportSource hono/jsx */
// packages/react/src/components/field-context/field-context.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { createContext, useContext } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { read, useAttribute, useComputed, type MaybeSignal } from "../../../lib/state";
import { joinIds } from "@design-css/core/internal";
import type { RegisterPart } from "./use-descriptions";

type Flag = boolean | undefined;

// Field.Root が中の入力欄に渡す値。Field 本体や CSS に依存せずに読めるよう、ここだけ分けている。
// あとから変わる値は、読む関数で渡す
export type FieldContextValue = {
  controlId?: string;
  labelId: string;
  helperTextId: string;
  errorTextId: string;
  /** 置いてある補足文とエラー文の id。aria-describedby に入れる */
  describedBy: () => string | undefined;
  /** 表示しているエラー文の id */
  errorId: () => string | undefined;
  /** Field.Label を置いているか */
  hasLabel: () => boolean;
  registerPart: RegisterPart;
  disabled: () => Flag;
  invalid: () => Flag;
  required: () => Flag;
  readonly: () => Flag;
};

export const FieldContext = createContext<FieldContextValue | null>(null);

/** Fieldset が無効か。中の部品は、自分や Field の値に関係なく無効になる */
export const FieldsetDisabledContext = createContext<(() => Flag) | null>(null);

/** 直接渡した disabled を、Field の値より優先して読む。Fieldset が無効なら、どちらも見ない */
export function useFieldDisabled(disabled: MaybeSignal<Flag>): () => Flag {
  const field = useContext(FieldContext);
  const fieldset = useContext(FieldsetDisabledContext);
  return useComputed(() => fieldset?.() || (read(disabled) ?? field?.disabled()));
}

/** Field の値で補う props */
type ControlProps = {
  id?: string | undefined;
  disabled?: MaybeSignal<Flag>;
  invalid?: MaybeSignal<Flag>;
  required?: MaybeSignal<Flag>;
  "aria-label"?: MaybeSignal<string | undefined>;
  "aria-labelledby"?: MaybeSignal<string | undefined>;
  "aria-describedby"?: MaybeSignal<string | undefined>;
  "aria-invalid"?: MaybeSignal<ComponentProps<"input">["aria-invalid"]>;
};

/**
 * 素の input / textarea / select に渡す props を作る。
 * 部品に直接渡した値を Field の値より優先する。Field と Fieldset の外では何も変えない
 */
export function useFieldControlProps<P extends ControlProps>(
  props: P,
): Omit<P, keyof ControlProps> & ControlProps {
  const field = useContext(FieldContext);
  const isInFieldset = useContext(FieldsetDisabledContext) !== null;
  const disabled = useFieldDisabled(props.disabled);
  if (!field) return isInFieldset ? { ...props, disabled: useAttribute(disabled) } : props;
  // id を直接渡すと Label の for と合わなくなるので、名前だけは aria-labelledby で結び付ける
  const labelledBy =
    props.id && field.controlId && props.id !== field.controlId
      ? props["aria-label"]
        ? undefined
        : field.labelId
      : undefined;
  return {
    ...props,
    id: props.id ?? field.controlId,
    disabled: useAttribute(disabled),
    required: useAttribute(() => read(props.required) ?? field.required()),
    invalid: useAttribute(
      () =>
        read(props.invalid) ??
        (read(props["aria-invalid"]) === undefined ? field.invalid() : undefined),
    ),
    "aria-labelledby": useAttribute(() => read(props["aria-labelledby"]) ?? labelledBy),
    "aria-describedby": useAttribute(() =>
      joinIds(field.describedBy(), read(props["aria-describedby"])),
    ),
  };
}

/** 直接渡した readOnly を、Field の値より優先して読む */
export function useFieldReadOnly(readonly: MaybeSignal<Flag>): () => Flag {
  const field = useContext(FieldContext);
  return useComputed(() => read(readonly) ?? field?.readonly());
}

type ArkRootProps = {
  ids?: object;
  disabled?: MaybeSignal<Flag>;
  invalid?: MaybeSignal<Flag>;
  required?: MaybeSignal<Flag>;
  readonly?: MaybeSignal<Flag>;
};

/**
 * Ark UI の部品の Root に渡す props を作る。
 * controlKey は、その部品の ids の中で、Field.Label が指す要素（実際に操作する要素）のキー
 */
export function useArkFieldProps<P extends ArkRootProps>(
  props: P,
  controlKey: "trigger" | "input",
): P {
  const field = useContext(FieldContext);
  const isInFieldset = useContext(FieldsetDisabledContext) !== null;
  const disabled = useFieldDisabled(props.disabled);
  if (!field) return isInFieldset ? { ...props, disabled: useAttribute(disabled) } : props;
  return {
    ...props,
    disabled: useAttribute(disabled),
    invalid: useAttribute(() => read(props.invalid) ?? field.invalid()),
    required: useAttribute(() => read(props.required) ?? field.required()),
    readonly: useAttribute(() => read(props.readonly) ?? field.readonly()),
    ids: {
      label: field.labelId,
      [controlKey]: field.controlId,
      ...props.ids,
    },
  };
}
