/** @jsxImportSource hono/jsx */
// packages/react/src/components/heading/heading.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";
import { Slot } from "../../lib/slot";

// 見た目は heading.css が data-* 属性に当てる。ここは属性を出すだけ
export type HeadingSize = "sm" | "md" | "lg";

export type HeadingProps = ComponentProps<"h2"> & {
  /** ページの見出しは lg、セクションは md（標準）、小見出しは sm。レベルは順に h1・h2・h3 になる */
  size?: HeadingSize;
  /** 大きさを変えずに見出しのレベルを変える場合に、h2 などを子に渡す */
  asChild?: boolean;
};

const levels = { lg: "h1", md: "h2", sm: "h3" } as const;

/** ページとセクションの見出し。Card や Dialog の中では、Card.Title や Dialog.Title を使う */
export function Heading({ size, asChild = false, ...props }: HeadingProps) {
  const Comp = asChild ? Slot : levels[size ?? "md"];
  return <Comp data-size={size} {...props} data-scope="heading" data-part="root" />;
}
