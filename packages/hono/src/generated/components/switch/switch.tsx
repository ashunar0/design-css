/** @jsxImportSource hono/jsx */
// packages/react/src/components/switch/switch.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps, ReactNode } from "../../../jsx";
import {
  ControlTextContext,
  useControlDescriptionId,
  useControlLabelId,
  useControlText,
  useToggleProps,
  type ToggleProps,
} from "../field-context";

// 見た目は switch.css と choice.css が素の <input type="checkbox" role="switch"> に当てる。
// 状態は :checked などの疑似クラスで見る

// <label> なので、中の Control と Label は id なしで結び付く
function Root(props: ComponentProps<"label">) {
  return (
    <ControlTextContext.Provider value={useControlText()}>
      {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- 入力欄は使う側が置く */}
      <label {...props} data-scope="switch" data-part="root" />
    </ControlTextContext.Provider>
  );
}

/** つまみも CSS が描く */
function Control(props: ToggleProps) {
  return (
    <input
      {...useToggleProps(props)}
      type="checkbox"
      // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- type="checkbox" なので、オンかオフかはブラウザが伝える
      role="switch"
      data-scope="switch"
      data-part="control"
    />
  );
}

function Label({ id, ...props }: ComponentProps<"span">) {
  return <span {...props} id={useControlLabelId(id)} data-scope="switch" data-part="label" />;
}

/** ラベルの下に置く補足文。Control の aria-describedby と結び付く */
function Description({ id, ...props }: ComponentProps<"span">) {
  return (
    <span {...props} id={useControlDescriptionId(id)} data-scope="switch" data-part="description" />
  );
}

export type SwitchProps = Omit<ToggleProps, "children"> & {
  /** ラベル。置かない場合は aria-label を渡す */
  children?: ReactNode;
  /** ラベルの下に置く補足文 */
  description?: ReactNode;
};

/**
 * 標準の形の Switch。className と style は囲み（Root）に、ほかは操作する要素（Control）に渡す。
 * 並べ方を変える場合は、Switch.Root から組み立てる
 */
function StandardSwitch({ children, description, class: className, style, ...props }: SwitchProps) {
  return (
    <Root class={className} style={style}>
      <Control {...props} />
      {children && <Label>{children}</Label>}
      {description && <Description>{description}</Description>}
    </Root>
  );
}

export const Switch = /* @__PURE__ */ Object.assign(StandardSwitch, {
  Root,
  Control,
  Label,
  Description,
});
