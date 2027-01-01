/** @jsxImportSource hono/jsx */
// packages/react/src/components/input/input.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import type { ComponentProps, ReactNode } from "../../../jsx";
import { read, type MaybeSignal } from "../../../lib/state";
import { useTextValue } from "../../../lib/use-text-value";
import { withIcon } from "./with-icon";

// 見た目は input.css が当てる。ここは属性を出すだけ
export type InputSize = "xs" | "sm" | "md" | "lg";

export type InputProps = Omit<ComponentProps<"input">, "size"> & {
  size?: InputSize;
  /** 枠をなくし、下線だけにする */
  flushed?: boolean;
  invalid?: MaybeSignal<boolean | undefined>;
  /** 最初の値。value と違い、そのあとの値は部品に任せる */
  defaultValue?: string | number;
  /** 枠の内側の左に置く飾りのアイコン。読み上げない */
  icon?: ReactNode;
};

function Input({
  size,
  flushed,
  invalid,
  icon,
  "aria-invalid": ariaInvalid,
  ...props
}: InputProps) {
  const input = (
    <input
      aria-invalid={computed(() => read(invalid) ? "true" : read(ariaInvalid))}
      data-size={size}
      data-flushed={flushed ? "" : undefined}
      {...useTextValue(props)}
      data-scope="input"
      data-part="root"
    />
  );
  // className などの props は、アイコンの有無に関係なく入力欄に渡る
  return withIcon(input, icon, size);
}

export { Input };
