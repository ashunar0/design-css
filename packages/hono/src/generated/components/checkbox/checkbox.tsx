/** @jsxImportSource hono/jsx */
// packages/react/src/components/checkbox/checkbox.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { useContext, useLayoutEffect, useRef } from "hono/jsx";
import type { ComponentProps, ReactNode } from "../../../jsx";
import { read, useWatch, type MaybeSignal } from "../../../lib/state";
import {
  afterChange,
  ControlTextContext,
  FieldContext,
  useControlDescriptionId,
  useControlLabelId,
  useControlText,
  useToggleProps,
  type ToggleProps,
} from "../field-context";

// 見た目は checkbox.css と choice.css が素の <input type="checkbox"> に当てる。状態は :checked などの疑似クラスで見る
type ControlProps = ToggleProps & {
  /** 一部だけ選択されている状態。HTML の属性が無いので、JS で input に設定する */
  indeterminate?: MaybeSignal<boolean | undefined>;
};

// <label> なので、中の Control と Label は id なしで結び付く
function Root(props: ComponentProps<"label">) {
  return (
    <ControlTextContext.Provider value={useControlText()}>
      {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- 入力欄は使う側が置く */}
      <label {...props} data-scope="checkbox" data-part="root" />
    </ControlTextContext.Provider>
  );
}

function Control({ indeterminate, ref, onChange, ...props }: ControlProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const latest = useRef(indeterminate);
  const sync = () => {
    if (inputRef.current) inputRef.current.indeterminate = read(latest.current) ?? false;
  };
  useLayoutEffect(() => {
    latest.current = indeterminate;
    sync();
  });
  useWatch(() => read(indeterminate), sync);
  const toggleProps = useToggleProps({
    ...props,
    onChange: (event) => {
      onChange?.(event);
      // クリックすると、ブラウザが indeterminate を外す。使う側が値を変えなければ、元に戻す
      afterChange(sync);
    },
    ref: (node) => {
      inputRef.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    },
  });
  return <input {...toggleProps} type="checkbox" data-scope="checkbox" data-part="control" />;
}

function Label({ id, ...props }: ComponentProps<"span">) {
  return <span {...props} id={useControlLabelId(id)} data-scope="checkbox" data-part="label" />;
}

/** ラベルの下に置く補足文。Control の aria-describedby と結び付く */
function Description({ id, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      id={useControlDescriptionId(id)}
      data-scope="checkbox"
      data-part="description"
    />
  );
}

// 並べるだけ。名前は、Field の中なら Field.Label、外なら aria-label か aria-labelledby で付ける
function Group(props: ComponentProps<"div">) {
  const field = useContext(FieldContext);
  const { hasLabel, describedBy } = field ?? {};
  const group = (
    <div
      role="group"
      aria-labelledby={computed(() => hasLabel?.() ? field?.labelId : undefined)}
      aria-describedby={computed(() => describedBy?.())}
      {...props}
      data-scope="checkbox"
      data-part="group"
    />
  );
  if (!field) return group;
  // Field の id と required は 1 つの入力欄のものなので、複数の Control には渡さない
  return (
    <FieldContext.Provider
      value={{
        ...field,
        controlId: undefined,
        // エラーの文だけは、各 Control にも付ける。VoiceOver（iOS）は、グループの説明を読み上げない
        describedBy: field.errorId,
        required: () => undefined,
      }}
    >
      {group}
    </FieldContext.Provider>
  );
}

export type CheckboxProps = Omit<ControlProps, "children"> & {
  /** ラベル。置かない場合は aria-label を渡す */
  children?: ReactNode;
  /** ラベルの下に置く補足文 */
  description?: ReactNode;
};

/**
 * 標準の形の Checkbox。className と style は囲み（Root）に、ほかは操作する要素（Control）に渡す。
 * 並べ方を変える場合は、Checkbox.Root から組み立てる
 */
function StandardCheckbox({ children, description, class: className, style, ...props }: CheckboxProps) {
  return (
    <Root class={className} style={style}>
      <Control {...props} />
      {children && <Label>{children}</Label>}
      {description && <Description>{description}</Description>}
    </Root>
  );
}

export const Checkbox = /* @__PURE__ */ Object.assign(StandardCheckbox, {
  Root,
  Control,
  Label,
  Description,
  Group,
});
