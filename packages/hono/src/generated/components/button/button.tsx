/** @jsxImportSource hono/jsx */
// packages/react/src/components/button/button.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { cloneElement, isValidElement } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { pressOnce } from "@design-css/core/internal";
import { Slot } from "../../lib/slot";
import { read, type MaybeSignal } from "../../../lib/state";

// 見た目は button.css が data-* 属性に当てる。ここは属性を出すだけ
export type ButtonTone = "neutral" | "primary" | "success" | "danger" | "warning" | "info";
export type ButtonEmphasis = "solid" | "subtle" | "outline" | "surface" | "ghost" | "plain";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "xl";

export type ButtonProps = Omit<ComponentProps<"button">, "disabled"> & {
  tone?: MaybeSignal<ButtonTone | undefined>;
  /** 指定しない場合は solid */
  emphasis?: ButtonEmphasis;
  size?: ButtonSize;
  /** 処理中。くるくるは CSS が描く。aria-disabled を付け、フォーカスを残したまま押せなくする */
  loading?: MaybeSignal<boolean | undefined>;
  disabled?: MaybeSignal<boolean | undefined>;
  asChild?: boolean;
};

// 真偽の属性は、真なら空文字で付け、偽なら付けない
const flag = (value: boolean | undefined) => (value ? "" : undefined);

function Button({
  tone,
  emphasis = "solid",
  size,
  loading,
  asChild = false,
  disabled,
  type,
  onClick,
  onKeyDown,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  // 処理中は disabled にしない（フォーカスを残す）。asChild で渡したリンクは disabled が効かない。
  // どちらも、Enter / Space での押下をここで止める
  const blocked = () => read(loading) || (asChild && read(disabled));
  /** 押せない間は、onClick を呼ばずに取り消す */
  const guard =
    (handler: ButtonProps["onClick"]): ButtonProps["onClick"] =>
    (event) =>
      blocked() ? event.preventDefault() : handler?.(event);
  // Slot は子の onClick を先に呼ぶので、子の分も包む
  const content =
    asChild && isValidElement(children)
      ? cloneElement(children, {
          onClick: guard((children.props as ButtonProps).onClick),
        } as object)
      : children;
  return (
    <Comp
      data-tone={tone}
      data-emphasis={emphasis}
      data-size={size}
      data-loading={computed(() => flag(read(loading)))}
      aria-busy={computed(() => read(loading) ? "true" : undefined)}
      aria-disabled={computed(() => blocked() ? "true" : undefined)}
      disabled={disabled}
      onClick={guard(onClick)}
      onKeyDown={pressOnce(onKeyDown)}
      {...(asChild ? {} : { type: type ?? "button" })}
      {...props}
      // Zag.js の部品の Trigger などに asChild で渡すと、外側の data-scope / data-part が props で来る。
      // 契約の部品として CSS が当たるよう、props より後ろに書いて契約の値を優先する
      data-scope="button"
      data-part="root"
    >
      {content}
    </Comp>
  );
}

export { Button };
