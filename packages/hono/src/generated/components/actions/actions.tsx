/** @jsxImportSource hono/jsx */
// packages/react/src/components/actions/actions.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";

export type ActionsProps = ComponentProps<"div"> & {
  /** 標準は end（右寄せ） */
  align?: "start" | "end" | "between";
};

/** ボタンを並べる行。フォームの末尾などに置く。Dialog では Dialog.Footer を使う。見た目は actions.css */
export function Actions({ align, ...props }: ActionsProps) {
  return <div data-align={align} {...props} data-scope="actions" data-part="root" />;
}
