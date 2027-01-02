/** @jsxImportSource hono/jsx */
// packages/react/src/components/toggle/toggle.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import type { ComponentProps, MouseEvent } from "../../../jsx";
import { pressOnce } from "@design-css/core/internal";
import { useControllable, type MaybeSignal } from "../../../lib/state";

// 見た目は toggle.css が aria-pressed に当てる。ここは、オンかどうかを持つことだけをする
export type ToggleSize = "xs" | "sm" | "md" | "lg";

export type ToggleItemProps = Omit<
  ComponentProps<"button">,
  "type" | "value" | "disabled" | "aria-pressed" | "aria-label"
> & {
  /** アイコンだけを置く場合の名前。正方形のボタンになる */
  label?: string;
  disabled?: MaybeSignal<boolean | undefined>;
};

export type ToggleProps = ToggleItemProps & {
  pressed?: MaybeSignal<boolean | undefined>;
  defaultPressed?: boolean;
  onPressedChange?: (details: { pressed: boolean }) => void;
  size?: ToggleSize;
};

/** オンとオフを切り替えるボタン。フォームで値を送信する場合は、Switch か Checkbox を使う */
export function Toggle({
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  label,
  size,
  disabled,
  onClick,
  onKeyDown,
  ...props
}: ToggleProps) {
  const [pressed, setPressed] = useControllable(pressedProp, defaultPressed, (next) =>
    onPressedChange?.({ pressed: next }),
  );
  return (
    <button
      type="button"
      aria-label={label}
      data-icon={label ? "" : undefined}
      data-size={size}
      {...props}
      disabled={disabled}
      aria-pressed={computed(() => pressed() ? "true" : "false")}
      onKeyDown={pressOnce(onKeyDown)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) setPressed(!pressed());
      }}
      data-scope="toggle"
      data-part="root"
    />
  );
}
