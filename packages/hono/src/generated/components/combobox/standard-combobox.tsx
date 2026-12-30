/** @jsxImportSource hono/jsx */
// packages/react/src/components/combobox/standard-combobox.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import type { InputValueChangeDetails, OpenChangeDetails } from "@zag-js/combobox";
import { useRef } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { read, useComputed, type MaybeSignal } from "../../../lib/state";
import { Combobox as Parts } from "./combobox";
import { useFilter } from "./use-filter";

export type ComboboxItem = string | { label: string; value: string; disabled?: boolean };

type ValueOf<T extends ComboboxItem> = T extends { value: infer V } ? V : T;

export type ComboboxProps<T extends ComboboxItem = ComboboxItem> = Omit<
  ComponentProps<typeof Parts.Root>,
  | "children"
  | "asChild"
  | "collection"
  | "multiple"
  | "allowCustomValue"
  | "inputValue"
  | "defaultInputValue"
  | "value"
  | "defaultValue"
  | "onValueChange"
> & {
  /** 候補。文字列だけを書くと、名前と値が同じになる */
  items: MaybeSignal<readonly T[]>;
  /** よみがななど、画面に表示しない文字でも検索できるようにする */
  keywords?: (item: NoInfer<T>) => string;
  /** 選択中の値。未選択は null */
  value?: MaybeSignal<ValueOf<NoInfer<T>> | null | undefined>;
  defaultValue?: ValueOf<NoInfer<T>> | null;
  /** 入力した文字をすべて消したときも null になるので、clearable を付けなくても null を受け取る */
  onValueChange?: (details: { value: ValueOf<NoInfer<T>> | null }) => void;
  /** 選択を解除するボタンを付ける */
  clearable?: boolean;
};

const toValues = (value: string | null | undefined) =>
  value === undefined ? undefined : value === null ? [] : [value];

/**
 * 標準の形の Combobox。入力した文字で items を絞り込み、1 つだけ選択する。aria-* は、入力欄に渡す。
 * 複数選択、グループ分け、サーバーでの検索、候補にない文字の入力は、Combobox.Root から組み立てる
 */
function StandardCombobox<const T extends ComboboxItem>({
  items,
  keywords,
  value,
  defaultValue,
  onValueChange,
  onInputValueChange,
  onOpenChange,
  placeholder,
  clearable,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...props
}: ComboboxProps<T>) {
  const options = useComputed(() =>
    read(items).map((item) => {
      const { label, value, disabled } =
        typeof item === "string" ? { label: item, value: item, disabled: false } : item;
      return { label, value, disabled, keywords: keywords?.(item) ?? "" };
    }),
  );
  const filter = useFilter({
    items: options,
    keywords: (option) => option.keywords,
  });
  const { collection } = filter;
  const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  return (
    <Parts.Root
      {...props}
      collection={computed(() => collection())}
      value={computed(() => toValues(read(value)))}
      defaultValue={toValues(defaultValue)}
      onValueChange={({ value: [next = null] }) =>
        onValueChange?.({ value: next as ValueOf<T> | null })
      }
      onInputValueChange={(details: InputValueChangeDetails) => {
        filter.onInputValueChange(details);
        onInputValueChange?.(details);
      }}
      onOpenChange={(details: OpenChangeDetails) => {
        clearTimeout(resetTimer.current);
        // 使う側が open を管理しているとき、Zag.js は、最後に受け取った指示を見て、フォーカスを入力欄に戻すかを決める。
        // Hono では、絞り込みの解除が open より先に届き、移った先から戻ってしまうので、閉じたあとに解除する
        if (details.open) filter.onOpenChange(details);
        else resetTimer.current = setTimeout(() => filter.onOpenChange(details));
        onOpenChange?.(details);
      }}
    >
      <Parts.Control>
        <Parts.Input
          placeholder={placeholder}
          aria-label={ariaLabel}
          // 値を渡さないときは属性ごと省く。undefined を渡すと、Label との結び付けが消える
          {...(ariaLabelledBy && { "aria-labelledby": ariaLabelledBy })}
          aria-describedby={ariaDescribedBy}
        />
        {clearable && <Parts.ClearTrigger />}
        <Parts.Trigger />
      </Parts.Control>
      <Parts.Content>
        <Dynamic>{() => collection().items.map((item) => (
          <Parts.Item key={item.value} item={item}>
            <Parts.ItemText>{item.label}</Parts.ItemText>
            <Parts.ItemIndicator />
          </Parts.Item>
        ))}</Dynamic>
        <Parts.Empty />
      </Parts.Content>
    </Parts.Root>
  );
}

export const Combobox = /* @__PURE__ */ Object.assign(StandardCombobox, Parts);
