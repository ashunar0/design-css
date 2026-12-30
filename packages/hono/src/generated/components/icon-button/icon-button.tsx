/** @jsxImportSource hono/jsx */
// packages/react/src/components/icon-button/icon-button.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { Button, type ButtonProps } from "../button";

export type IconButtonProps = Omit<ButtonProps, "aria-label"> & {
  /** 操作の名前。アイコンだけでは伝わらないので、読み上げに使う */
  label: string;
  /** 丸くする */
  round?: boolean;
};

/** アイコンだけの正方形のボタン。ツールバーに並べる前提で、emphasis を指定しない場合は ghost になる。見た目は button.css */
export function IconButton({ label, emphasis = "ghost", round, ...props }: IconButtonProps) {
  return (
    <Button
      {...props}
      emphasis={emphasis}
      // Zag.js の部品の Trigger に asChild で渡すと、英語の aria-label が props で来ることがある。label を優先する
      aria-label={label}
      data-icon=""
      data-round={round ? "" : undefined}
    />
  );
}
