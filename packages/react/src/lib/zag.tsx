"use client";

import type { Machine, MachineSchema, Service } from "@zag-js/core";
import { mergeProps, normalizeProps, useMachine as useZagMachine } from "@zag-js/react";
import {
  cloneElement,
  isValidElement,
  useCallback,
  useId,
  type ComponentProps,
  type JSX,
  type ReactNode,
  type Ref,
} from "react";
import { composeRefs } from "@design-css/core/internal";

// Zag.js と React をつなぐ。Hono 用は packages/hono/src/lib/zag.tsx。
// 部品は 1 つのコードから両方を作るので、React と Hono で違うことは、この 2 つのファイルに書く

/** 要素の props。asChild なら、要素を作らずに、子の要素に属性を付ける */
export type PartProps<Tag extends keyof JSX.IntrinsicElements> = ComponentProps<Tag> & {
  asChild?: boolean;
};

/** 部品の Root が受け取る、Zag.js の設定。P は select.Props など */
export type MachineProps<P> = Omit<P, "id" | "dir" | "getRootNode" | "readOnly"> & {
  id?: string;
  readOnly?: boolean;
};

/**
 * Zag.js の部品を動かす。戻り値の api().getTriggerProps() などを Part の zag に渡す。
 * props は、状態の変化を追えるように、関数で渡す
 */
export function useMachine<T extends MachineSchema, Api>(
  machine: Machine<T>,
  connect: (service: Service<T>, normalize: typeof normalizeProps) => Api,
  props: () => Partial<T["props"]> & { id?: string },
): () => Api {
  const generatedId = useId();
  const { id, ...given } = props();
  const service = useZagMachine(machine, {
    dir: "ltr",
    ...given,
    id: id ?? generatedId,
  } as Partial<T["props"]>);
  const api = connect(service, normalizeProps);
  return () => api;
}

type AnyProps = Record<string, unknown>;

/** Zag.js が返す属性と、使う側の属性を合わせて、要素を描く。イベントは、使う側のものを先に呼ぶ */
export function Part({
  as,
  zag,
  asChild = false,
  children,
  ref,
  ...props
}: AnyProps & {
  as: string;
  zag: object;
  asChild?: boolean;
  children?: ReactNode;
  // 要素の型は、呼ぶ側の PartProps で決まる
  ref?: Ref<any>;
}) {
  const child = asChild && isValidElement<AnyProps>(children) ? children : null;
  const childRef = child?.props.ref as Ref<unknown> | undefined;
  const setRef = useCallback(
    (element: unknown) => composeRefs(ref, childRef)(element),
    [ref, childRef],
  );
  const merged = mergeProps(zag, props);
  if (asChild)
    // oxlint-disable-next-line react/refs -- ref に関数を渡すだけで、中身は読まない
    return child && cloneElement(child, { ...mergeProps(merged, child.props), ref: setRef });
  const Tag = as as "div";
  return (
    <Tag {...merged} ref={ref}>
      {children}
    </Tag>
  );
}

/** 最初に選択しておく <option> の属性。React は、<select> の defaultValue で決まるので要らない */
export const initialOption = (_selected: boolean) => ({});
