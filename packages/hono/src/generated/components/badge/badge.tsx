/** @jsxImportSource hono/jsx */
// packages/react/src/components/badge/badge.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import type { ComponentProps } from "../../../jsx";
import type { MaybeSignal } from "../../../lib/state";

// 見た目は badge.css が data-* 属性に当てる。ここは属性を出すだけ
export type BadgeTone = "neutral" | "primary" | "success" | "danger" | "warning" | "info";
export type BadgeEmphasis = "subtle" | "solid" | "outline";
export type BadgeSize = "sm" | "md" | "lg";

export type BadgeProps = ComponentProps<"span"> & {
  tone?: MaybeSignal<BadgeTone | undefined>;
  /** 指定しない場合は subtle */
  emphasis?: BadgeEmphasis;
  size?: BadgeSize;
};

/** 状態や分類を示す。選択した条件のように、外せるものは Tag を使う */
function Badge({ tone, emphasis = "subtle", size, ...props }: BadgeProps) {
  return (
    <span
      data-tone={tone}
      data-emphasis={emphasis}
      data-size={size}
      {...props}
      data-scope="badge"
      data-part="root"
    />
  );
}

export { Badge };
