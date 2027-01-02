import type { ComponentProps } from "react";

// 見た目は separator.css が data-* 属性に当てる。ここは属性を出すだけ
export type SeparatorProps = ComponentProps<"div"> & {
  /** 標準は horizontal。vertical は、横に並べた要素の間に置く */
  orientation?: "horizontal" | "vertical";
  /** 標準の true では、読み上げない。見出しなどがなく、線だけで内容が分かれる場合に false にする */
  decorative?: boolean;
};

/** 区切り線。前後の余白は付けない。Menu の中では Menu.Separator を使う */
export function Separator({ orientation, decorative = true, ...props }: SeparatorProps) {
  return (
    <div
      role={decorative ? undefined : "separator"}
      aria-orientation={decorative ? undefined : orientation}
      data-orientation={orientation}
      {...props}
      data-scope="separator"
      data-part="root"
    />
  );
}
