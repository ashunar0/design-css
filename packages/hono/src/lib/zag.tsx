/** @jsxImportSource hono/jsx */
// packages/react/src/lib/zag.tsx の Hono 用。Zag.js と Hono をつなぐ処理は packages/zag-hono-jsx にあり、
// ここには @design-css/hono の部品だけで使う処理を書く。
// 状態が変わっても部品は描き直さず、要素の属性のうち、変わったものだけを書き換える
import type { Machine, MachineSchema, Service } from "@zag-js/core";
import { cloneElement, isValidElement, useId, type JSX } from "hono/jsx";
import { computed } from "hono/jsx/signal";
import {
  mergeProps,
  normalizeProps,
  useMachine as useZagMachine,
  useSpreadProps,
} from "zag-hono-jsx";
import { isSignal } from "zag-hono-jsx/signal";
import { composeRefs } from "@design-css/core/internal";
import type { ComponentProps, ReactElement, ReactNode, Ref } from "../jsx";
import { readProps, useOnce, type MaybeSignal } from "./state";

type AnyProps = Record<string, unknown>;

/** 要素の props。asChild なら、要素を作らずに、子の要素に属性を付ける */
export type PartProps<Tag extends keyof JSX.IntrinsicElements> = ComponentProps<Tag> & {
  asChild?: boolean;
};

/** 部品の Root が受け取る、Zag.js の設定。P は select.Props など。イベントのほかは、signal でも渡せる */
export type MachineProps<P> = {
  [K in keyof Omit<P, "id" | "dir" | "getRootNode" | "readOnly">]: K extends `on${string}`
    ? P[K]
    : MaybeSignal<P[K]>;
} & { id?: string; readonly?: MaybeSignal<boolean | undefined> };

type Given<P> = {
  [K in keyof Omit<P, "readOnly">]?: MaybeSignal<P[K] | undefined>;
} & { id?: string; readonly?: MaybeSignal<boolean | undefined> };

/**
 * Zag.js の部品を動かす。戻り値の api().getTriggerProps() などを Part の zag に渡す。
 * props は、状態の変化を追えるように、関数で渡す
 */
export function useMachine<T extends MachineSchema, Api>(
  machine: Machine<T>,
  connect: (service: Service<T>, normalize: typeof normalizeProps) => Api,
  props: () => Given<T["props"]>,
): () => Api {
  const generatedId = useId();
  const service = useZagMachine(machine, () => {
    // 変換した部品では、readOnly の名前が readonly になる
    const { id, readonly, ...given } = props() as AnyProps;
    return {
      dir: "ltr",
      ...given,
      id: id ?? generatedId,
      readOnly: readonly,
    } as AnyProps as Partial<T["props"]>;
  });
  const api = computed(() => connect(service, normalizeProps));
  return () => api.value;
}

/** 使う側の属性にも、Zag.js の属性と同じ変換をする */
const toHono = (props: AnyProps) => normalizeProps.element(readProps<AnyProps>(props)) as AnyProps;

/**
 * Zag.js が返す属性と、使う側の属性を合わせて、要素を描く。イベントは、使う側のものを先に呼ぶ。
 * 変わった属性は、useSpreadProps が要素に書く
 */
export function Part({
  as,
  zag,
  asChild = false,
  children,
  ref,
  ...own
}: AnyProps & {
  as: string;
  /** 変換した部品では関数。読んだ状態が変わると、属性を更新する */
  zag: object | (() => object);
  asChild?: boolean;
  children?: ReactNode;
  // 要素の型は、呼ぶ側の PartProps で決まる
  ref?: Ref<any>;
}) {
  const child =
    asChild && isValidElement(children)
      ? (children as unknown as ReactElement & { props: AnyProps })
      : null;
  const { ref: childRef, ...childProps } = child?.props ?? {};
  const readZag = () => (typeof zag === "function" ? zag() : zag) as AnyProps;
  // 入力欄の最初の文字。そのあとは Zag.js が要素に書く
  const initialValue = useOnce(() => (as === "input" ? readZag().value : undefined));
  const latest = computed(() => ({
    refs: [ref, childRef as Ref<unknown> | undefined],
    childProps: toHono(childProps),
  }));
  // signal がなければ、状態が変わっても同じなので、描くときに 1 回だけ変換する。
  // computed で包むと、200 項目の一覧では、毎回変換するより遅い
  const ownProps = Object.values(own).some(isSignal) ? null : toHono(own);
  const { ref: spreadRef, ...attributes } = useSpreadProps(
    () => {
      // 最初の選択は initialOption で、入力欄の最初の文字は initialValue で決める
      const { value: _, ...zagProps } = readZag();
      return mergeProps(zagProps, ownProps ?? toHono(own));
    },
    // 子に直接書いた属性を優先する
    { isFixed: (name) => latest.peek().childProps[name] !== undefined },
  );
  const setRef = useOnce(() => (element: HTMLElement) => {
    const stop = spreadRef(element);
    const detach = composeRefs(...latest.peek().refs)(element);
    return () => {
      stop();
      detach();
    };
  });

  const all: AnyProps = {
    ...attributes,
    ...(initialValue !== undefined && { value: initialValue }),
  };
  if (asChild)
    return (
      child &&
      // oxlint-disable-next-line react/refs -- ref に関数を渡すだけで、中身は読まない
      cloneElement(child, {
        ...mergeProps(all, toHono(childProps)),
        ref: setRef,
      } as never)
    );
  const Tag = as as "div";
  // ほかの属性を付けたあとに ref を呼ぶよう、最後に書く。
  // 中身が undefined でも書くと、サーバーの HTML が <hr></hr> になる
  return children === undefined ? (
    <Tag {...all} ref={setRef as never} />
  ) : (
    <Tag {...all} ref={setRef as never}>
      {children}
    </Tag>
  );
}

/** 最初に選択しておく <option> の属性 */
export const initialOption = (selected: boolean) => ({ selected });
