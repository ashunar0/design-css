/** @jsxImportSource hono/jsx */
// packages/react/src/components/fieldset/fieldset.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { createContext, useContext, useId } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { read, useComputed, type MaybeSignal } from "../../../lib/state";
import { FieldsetDisabledContext } from "../field-context/field-context";
import {
  useDescriptions,
  useRegisterPart,
  type RegisterPart,
} from "../field-context/use-descriptions";

// 見た目は fieldset.css と field.css が素の <fieldset> と <legend> に当てる。ここは id の結び付けと、無効の伝達だけ
type FieldsetContextValue = {
  helperTextId: string;
  errorTextId: string;
  registerPart: RegisterPart;
  invalid: () => boolean | undefined;
  required: () => boolean | undefined;
};
const FieldsetContext = createContext<FieldsetContextValue | null>(null);

// 真偽の属性は、真なら空文字で付け、偽なら付けない
const flag = (value: boolean | undefined) => (value ? "" : undefined);

export type FieldsetRootProps = Omit<ComponentProps<"fieldset">, "disabled"> & {
  /** 中の入力欄とボタンを、まとめて無効にする */
  disabled?: MaybeSignal<boolean | undefined>;
  /** ErrorText を表示する */
  invalid?: MaybeSignal<boolean | undefined>;
  /** RequiredIndicator を表示する。中の入力欄の required は、それぞれに指定する */
  required?: MaybeSignal<boolean | undefined>;
};

/** 複数の入力欄を 1 つの見出しでまとめる */
function Root({
  disabled: disabledProp,
  invalid: invalidProp,
  required: requiredProp,
  "aria-describedby": ariaDescribedBy,
  ...props
}: FieldsetRootProps) {
  const id = useId();
  const helperTextId = `${id}-helper-text`;
  const errorTextId = `${id}-error-text`;
  const outerDisabled = useContext(FieldsetDisabledContext);
  const disabled = useComputed(() => outerDisabled?.() || read(disabledProp));
  const invalid = useComputed(() => read(invalidProp));
  const required = useComputed(() => read(requiredProp));
  const { describedBy, registerPart } = useDescriptions({ invalid, helperTextId, errorTextId });
  return (
    <FieldsetDisabledContext.Provider value={disabled}>
      <FieldsetContext.Provider
        value={{ helperTextId, errorTextId, registerPart, invalid, required }}
      >
        <fieldset
          disabled={computed(() => disabled())}
          data-invalid={computed(() => flag(invalid()))}
          aria-describedby={computed(() => ariaDescribedBy ?? describedBy())}
          {...props}
          data-scope="fieldset"
          data-part="root"
        />
      </FieldsetContext.Provider>
    </FieldsetDisabledContext.Provider>
  );
}

/** 見出し。Root の先頭に置く */
function Legend({
  optional,
  ...props
}: ComponentProps<"legend"> & {
  /** 「任意」の印を付ける */
  optional?: boolean;
}) {
  const required = useContext(FieldsetContext)?.required;
  return (
    <legend
      data-optional={computed(() => flag(optional && !required?.()))}
      {...props}
      data-scope="fieldset"
      data-part="legend"
    />
  );
}

/** Root が required のときだけ表示する。必須であることは中の入力欄の required で伝わるので、読み上げない */
function RequiredIndicator({ children = "必須", ...props }: ComponentProps<"span">) {
  const required = useContext(FieldsetContext)?.required;
  return (
    <>
      <Dynamic>{() => required?.() ? (
        <span aria-hidden="true" {...props} data-scope="fieldset" data-part="required-indicator">
          {children}
        </span>
      ) : null}</Dynamic>
    </>
  );
}

function HelperText({ id: idProp, ...props }: ComponentProps<"span">) {
  const fieldset = useContext(FieldsetContext);
  const id = idProp ?? fieldset?.helperTextId;
  useRegisterPart(fieldset?.registerPart, "helper", () => id);
  return <span {...props} id={id} data-scope="fieldset" data-part="helper-text" />;
}

/** Root が invalid のときだけ文を表示する。Field.ErrorText と同じく、エラーがないときも置いておく */
function ErrorText({ id: idProp, children, ...props }: ComponentProps<"span">) {
  const fieldset = useContext(FieldsetContext);
  const id = idProp ?? fieldset?.errorTextId;
  const invalid = fieldset?.invalid;
  useRegisterPart(fieldset?.registerPart, "error", () => (invalid?.() ? id : undefined));
  return (
    <span aria-live="polite" {...props} id={id} data-scope="fieldset" data-part="error-text">
      <Dynamic>{() => invalid?.() ? children : null}</Dynamic>
    </span>
  );
}

export const Fieldset = { Root, Legend, RequiredIndicator, HelperText, ErrorText };
