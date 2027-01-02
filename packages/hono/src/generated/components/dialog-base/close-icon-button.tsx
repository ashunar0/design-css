/** @jsxImportSource hono/jsx */
// packages/react/src/components/dialog-base/close-icon-button.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { Icon } from "../icon";
import { IconButton, type IconButtonProps } from "../icon-button";

export type DialogCloseButtonProps = Omit<
  IconButtonProps,
  "asChild" | "label" | "size" | "children"
> & {
  /** 読み上げの名前 */
  label?: string;
};

/** × のボタン。CloseTrigger の中に置く */
export function DialogCloseIconButton({ label = "閉じる", ...props }: DialogCloseButtonProps) {
  return (
    <IconButton {...props} label={label} size="sm">
      <Icon>
        {/* Lucide の X と同じ形 */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width={2}
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </Icon>
    </IconButton>
  );
}
