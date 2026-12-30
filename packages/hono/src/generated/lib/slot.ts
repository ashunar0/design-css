// packages/react/src/lib/slot.ts から作ったファイル。直接編集しない（pnpm build:hono）
import { cloneElement, isValidElement } from "hono/jsx";
import type { ReactNode } from "../../jsx";
import { type MaybeSignal, read } from "../../lib/state";

type SlotProps = {
  children?: ReactNode;
  class?: MaybeSignal<string | undefined>;
  [key: string]: unknown;
};

export function Slot({ children, ...slotProps }: SlotProps) {
  if (!isValidElement(children)) return null;
  const childProps = children.props as Record<string, unknown>;
  return cloneElement(children, mergeProps(slotProps, childProps));
}

function mergeProps(
  slot: Record<string, unknown>,
  child: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...slot };
  for (const [key, value] of Object.entries(child)) {
    if (key === "class") {
      merged.class = [read(slot.class), read(value)].filter(Boolean).join(" ") || undefined;
    } else if (
      key.startsWith("on") &&
      typeof value === "function" &&
      typeof slot[key] === "function"
    ) {
      const slotHandler = slot[key] as (...args: unknown[]) => unknown;
      const childHandler = value as (...args: unknown[]) => unknown;
      // 子のものを先に呼ぶ。利用側が preventDefault したら、部品は動作しない
      merged[key] = (...args: unknown[]) => {
        childHandler(...args);
        slotHandler(...args);
      };
    } else if (value !== undefined) {
      merged[key] = value;
    }
  }
  // undefined を渡すと、受け取った props を自分の className の後ろに広げる部品で、className が消える
  if (merged.class === undefined) delete merged.class;
  return merged;
}
