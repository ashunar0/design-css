/** @jsxImportSource hono/jsx */
// packages/react/src/components/skeleton/skeleton.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";

// 見た目は skeleton.css が当てる。ここは属性を出すだけ
export type SkeletonProps = ComponentProps<"span"> & {
  /** 文字の代わりに置く。高さが、周りの文字の 1 行分になる */
  text?: boolean;
};

/**
 * 読み込み中に、内容の代わりに置く灰色の面。大きさと形は className か style で決める。
 * 読み上げないので、読み込み中であることは、囲む要素の aria-busy や Spinner で伝える
 */
export function Skeleton({ text, ...props }: SkeletonProps) {
  return (
    <span
      data-text={text ? "" : undefined}
      aria-hidden="true"
      {...props}
      data-scope="skeleton"
      data-part="root"
    />
  );
}
