/** @jsxImportSource hono/jsx */
// packages/react/src/components/kbd/kbd.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";

// 見た目は kbd.css が当てる。ここは属性を出すだけ
export type KbdProps = ComponentProps<"kbd">;

/** キーボードのキー。組み合わせは、キーごとに 1 つずつ置く */
export function Kbd(props: KbdProps) {
  return <kbd {...props} data-scope="kbd" data-part="root" />;
}
