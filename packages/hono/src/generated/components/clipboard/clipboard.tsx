/** @jsxImportSource hono/jsx */
// packages/react/src/components/clipboard/clipboard.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { useCopy } from "../../../functions/hooks";
import { read, type MaybeSignal } from "../../../lib/state";
import { Button, type ButtonProps } from "../button";
import { Icon } from "../icon";
import { IconButton } from "../icon-button";
import { VisuallyHidden } from "../visually-hidden";

export type ClipboardProps = Omit<ButtonProps, "asChild" | "loading" | "value" | "aria-label"> & {
  /** コピーする文字列 */
  value: MaybeSignal<string>;
  /** アイコンだけのボタンの名前。同じ画面に 2 つ以上ある場合は、何をコピーするかがわかる名前にする */
  label?: string;
  /** コピーできたときに読み上げる文。画面には出ない */
  copiedLabel?: string;
  /** コピーできなかったときに読み上げる文。画面には出ない */
  failedLabel?: string;
  /** 結果のアイコンを表示する時間（ミリ秒）。標準は 1500 */
  timeout?: number;
};

/**
 * 文字列をコピーするボタン。children がなければ、アイコンだけのボタンになる。
 * 文字列をサーバーから取得する場合や、結果を通知で表示する場合は、useCopy を使う
 */
export function Clipboard({
  value,
  label = "コピー",
  copiedLabel = "コピーしました",
  failedLabel = "コピーできませんでした",
  timeout,
  onClick,
  children,
  ...props
}: ClipboardProps) {
  const { state, copy } = useCopy(timeout);
  const press: ButtonProps["onClick"] = (event) => {
    onClick?.(event);
    if (!event.defaultPrevented) void copy(read(value));
  };
  const icon = (
    <Icon>
      {/* Lucide の Copy / Check / CircleAlert と同じ形 */}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width={2}
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <Dynamic>{() => read(state) === "copied" ? (
          <path d="M20 6 9 17l-5-5" />
        ) : read(state) === "failed" ? (
          <>
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4m0 4h.01" />
          </>
        ) : (
          <>
            <rect width="14" height="14" x="8" y="8" rx="2" />
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
          </>
        )}</Dynamic>
      </svg>
    </Icon>
  );
  return (
    <span data-state={computed(() => read(state))} data-scope="clipboard" data-part="root">
      {children ? (
        <Button {...props} onClick={press}>
          {icon}
          {children}
        </Button>
      ) : (
        <IconButton {...props} label={label} onClick={press}>
          {icon}
        </IconButton>
      )}
      {/* 中身が変わったときに読み上げられるので、空のまま先に置いておく */}
      <VisuallyHidden role="status">
        <Dynamic>{() => read(state) === "copied" ? copiedLabel : read(state) === "failed" ? failedLabel : ""}</Dynamic>
      </VisuallyHidden>
    </span>
  );
}
