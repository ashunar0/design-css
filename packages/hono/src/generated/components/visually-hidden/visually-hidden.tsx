/** @jsxImportSource hono/jsx */
// packages/react/src/components/visually-hidden/visually-hidden.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";

/** 画面には出さず、読み上げにだけ出す文。リンクやボタンは、フォーカスの位置が見えなくなるので入れない */
function VisuallyHidden(props: ComponentProps<"span">) {
  return <span {...props} data-scope="visually-hidden" data-part="root" />;
}

export { VisuallyHidden };
