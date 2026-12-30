// packages/react/src/components/field-context/use-toggle-props.ts から作ったファイル。直接編集しない（pnpm build:hono）
import { useLayoutEffect, useRef } from "hono/jsx";
import type { ChangeEvent, ComponentProps, MouseEvent } from "../../../jsx";
import { read, useAttribute, type MaybeSignal } from "../../../lib/state";
import { useFormReset } from "../../../lib/use-form-reset";
import { useFieldControlProps, useFieldReadOnly } from "./field-context";
import { undoToggle } from "@design-css/core/internal";
import { useControlTextProps } from "./use-control-text";

type Flag = boolean | undefined;

export type ToggleProps = Omit<
  ComponentProps<"input">,
  "type" | "role" | "size" | "checked" | "disabled" | "required" | "readOnly"
> & {
  checked?: MaybeSignal<Flag>;
  disabled?: MaybeSignal<Flag>;
  required?: MaybeSignal<Flag>;
  readonly?: MaybeSignal<Flag>;
  invalid?: MaybeSignal<Flag>;
  /** 最初の状態。checked と違い、そのあとの状態は部品に任せる */
  defaultChecked?: boolean;
};

/** 使う側が、受け取った変更を値に反映し終わったあとに呼ぶ。Hono は、描き直しをマイクロタスクで行う */
export const afterChange = (run: () => void) => queueMicrotask(run);

/**
 * 使う側が値を持つ checkbox と radio の表示を、フォームのリセットのあとも値に合わせる。ref を要素に渡す。
 * リセットは React に伝わらず、合わせないと、値はオンのまま表示だけがオフになる。
 * <form action> では、送信が終わるたびに React がリセットする
 */
export function useCheckedRef(
  checked: MaybeSignal<Flag>,
  ref: ComponentProps<"input">["ref"],
): { ref: NonNullable<ComponentProps<"input">["ref"]>; sync: () => void } {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const latest = useRef(checked);
  useLayoutEffect(() => {
    latest.current = checked;
  });
  const sync = () => {
    const value = read(latest.current);
    if (typeof value === "boolean" && inputRef.current) inputRef.current.checked = value;
  };
  useFormReset(() => inputRef.current, sync, { formAction: true });
  return {
    ref: (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof ref === "function") return ref(node);
      // oxlint-disable-next-line react/immutability -- 使う側が渡した ref に要素を入れる
      if (ref) ref.current = node;
    },
    /** 今の値に表示を合わせる */
    sync,
  };
}

/** Checkbox と Switch の <input> に渡す props（ref も含む）。Field の値、補足文、エラー、読み取り専用を反映する */
export function useToggleProps({
  readonly: readOnlyProp,
  checked,
  defaultChecked,
  onClick,
  onChange,
  ref,
  ...rest
}: ToggleProps) {
  const readonly = useFieldReadOnly(readOnlyProp);
  const {
    invalid,
    "aria-invalid": ariaInvalid,
    ...props
  } = useFieldControlProps(useControlTextProps(rest));
  const input = useCheckedRef(checked, ref);
  return {
    ref: input.ref,
    "aria-invalid": useAttribute(() => (read(invalid) ? ("true" as const) : read(ariaInvalid))),
    "aria-readonly": useAttribute(() => (readonly() ? ("true" as const) : undefined)),
    ...props,
    // 指定があるものだけを渡す（checked と defaultChecked の両方は渡せない）
    ...(checked !== undefined
      ? { checked }
      : defaultChecked !== undefined
        ? { checked: defaultChecked }
        : {}),
    onClick: (event: MouseEvent<HTMLInputElement>) => {
      onClick?.(event);
      if (readonly()) event.preventDefault();
    },
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      if (readonly()) return undoToggle(event);
      if (!onChange) return;
      onChange(event);
      // 使う側が値を変えなければ、表示も元に戻す。React は自分で戻すが、Hono は戻さない
      afterChange(input.sync);
    },
  };
}
