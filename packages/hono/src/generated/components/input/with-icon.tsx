/** @jsxImportSource hono/jsx */
// packages/react/src/components/input/with-icon.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ReactElement, ReactNode } from "../../../jsx";
import type { InputSize } from "./input";

/** アイコンがあるときだけ、入力欄を枠で囲む。Field.Input も使う */
export function withIcon(input: ReactElement, icon: ReactNode, size: InputSize | undefined) {
  if (!icon) return input;
  return (
    <span data-size={size} data-scope="input" data-part="control">
      <span aria-hidden="true" data-scope="input" data-part="icon">
        {icon}
      </span>
      {input}
    </span>
  );
}
