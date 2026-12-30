/** @jsxImportSource hono/jsx */
// packages/react/src/components/link/link.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";
import { Slot } from "../../lib/slot";

export type LinkProps = ComponentProps<"a"> & {
  /** 子の要素に見た目だけを渡す。ルーターの Link や、ページを移動しない操作の button に使う */
  asChild?: boolean;
};

/** 文や表の中に置くリンク。文字の大きさと太さは周りに合わせる。見た目は link.css */
export function Link({ asChild = false, ...props }: LinkProps) {
  const Comp = asChild ? Slot : "a";
  return <Comp {...props} data-scope="link" data-part="root" />;
}
