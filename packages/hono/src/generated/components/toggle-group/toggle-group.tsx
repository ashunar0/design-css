/** @jsxImportSource hono/jsx */
// packages/react/src/components/toggle-group/toggle-group.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { createContext, useContext } from "hono/jsx";
import type { ComponentProps, MouseEvent } from "../../../jsx";
import { pressOnce } from "@design-css/core/internal";
import { read, useControllable, type MaybeSignal } from "../../../lib/state";
import type { ToggleItemProps, ToggleSize } from "../toggle";

// 見た目は toggle.css と toggle-group.css。オンとオフを切り替えるボタン（aria-pressed）を role="group" で囲む。
// 1 つだけ選択する場合も radio にしない。もう一度押すと外れ、矢印キーで移らないので、radio と読み上げると操作が食い違う
type ToggleGroupContextValue = {
  value: () => string[];
  toggle: (item: string) => void;
  disabled: () => boolean | undefined;
  size?: ToggleSize;
};
const ToggleGroupContext = createContext<ToggleGroupContextValue | null>(null);

function useToggleGroup() {
  const context = useContext(ToggleGroupContext);
  if (!context) throw new Error("ToggleGroup.Item は ToggleGroup.Root の中に置く");
  return context;
}

export type ToggleGroupRootProps = Omit<
  ComponentProps<"div">,
  "value" | "defaultValue" | "onChange"
> & {
  /** オンの項目の value の配列。1 つだけ選択する場合も配列で渡す */
  value?: MaybeSignal<string[] | undefined>;
  defaultValue?: string[];
  onValueChange?: (details: { value: string[] }) => void;
  /** 複数の項目を同時にオンにできるようにする。標準では、ほかの項目を押すとオフになる */
  multiple?: boolean;
  disabled?: MaybeSignal<boolean | undefined>;
  size?: ToggleSize;
};

/** Toggle の集まり。必ず 1 つを選択する場合と、フォームで値を送信する場合は、SegmentGroup か Checkbox.Group を使う */
function Root({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  multiple = false,
  disabled,
  size,
  ...props
}: ToggleGroupRootProps) {
  const [value, setValue] = useControllable(valueProp, defaultValue, (next) =>
    onValueChange?.({ value: next }),
  );
  const isDisabled = () => read(disabled);
  const toggle = (item: string) => {
    if (value().includes(item)) setValue(value().filter((other) => other !== item));
    else setValue(multiple ? [...value(), item] : [item]);
  };
  return (
    <ToggleGroupContext.Provider value={{ value, toggle, disabled: isDisabled, size }}>
      <div
        role="group"
        aria-disabled={computed(() => isDisabled() ? "true" : undefined)}
        {...props}
        data-scope="toggle-group"
        data-part="root"
      />
    </ToggleGroupContext.Provider>
  );
}

function Item({
  value,
  label,
  disabled,
  onClick,
  onKeyDown,
  ...props
}: ToggleItemProps & { value: string }) {
  const group = useToggleGroup();
  const isPressed = () => group.value().includes(value);
  return (
    <button
      type="button"
      aria-label={label}
      data-icon={label ? "" : undefined}
      data-size={group.size}
      {...props}
      disabled={computed(() => read(disabled) || group.disabled())}
      aria-pressed={computed(() => isPressed() ? "true" : "false")}
      onKeyDown={pressOnce(onKeyDown)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) group.toggle(value);
      }}
      data-scope="toggle-group"
      data-part="item"
    />
  );
}

export const ToggleGroup = { Root, Item };
