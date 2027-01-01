import type { ComponentProps } from "react";
import { read, type MaybeSignal } from "../../lib/state";
import { useTextareaProps, useTextValue } from "../../lib/use-text-value";
import type { InputSize } from "../input";

// 見た目は input.css と textarea.css が当てる。ここは属性を出すだけ
export type TextareaProps = ComponentProps<"textarea"> & {
  size?: InputSize;
  invalid?: MaybeSignal<boolean | undefined>;
  /** 最初の値。value と違い、そのあとの値は部品に任せる */
  defaultValue?: string | number;
};

function Textarea({ size, invalid, "aria-invalid": ariaInvalid, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={read(invalid) ? "true" : read(ariaInvalid)}
      data-size={size}
      {...useTextareaProps(useTextValue(props))}
      data-scope="textarea"
      data-part="root"
    />
  );
}

export { Textarea };
