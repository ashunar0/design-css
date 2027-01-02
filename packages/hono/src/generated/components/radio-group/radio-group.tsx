/** @jsxImportSource hono/jsx */
// packages/react/src/components/radio-group/radio-group.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { Dynamic } from "../../../lib/state";
import type { ChangeEvent, ComponentProps, ReactNode } from "../../../jsx";
import { read, type MaybeSignal } from "../../../lib/state";
import { useControlDescriptionId } from "../field-context";
import {
  RadioControl,
  RadioItem,
  RadioLabel,
  RadioRoot,
  RadioText,
  type RadioControlProps,
  type RadioItemProps,
  type RadioRootProps,
} from "../radio-base";

// 見た目は radio-group.css と choice.css が素の <input type="radio"> に当てる。状態は :checked などの疑似クラスで見る。
// 値と操作は radio-base が受け持つ
export type RadioGroupRootProps = RadioRootProps;

function Root(props: RadioGroupRootProps) {
  return <RadioRoot {...props} data-scope="radio-group" data-part="root" />;
}

/** Field の中では使わず、Field.Label を置く */
function Label(props: ComponentProps<"span">) {
  return <RadioLabel {...props} data-scope="radio-group" data-part="label" />;
}

function Item(props: RadioItemProps) {
  return <RadioItem {...props} data-scope="radio-group" data-part="item" />;
}

function ItemControl(props: RadioControlProps) {
  return <RadioControl {...props} data-scope="radio-group" data-part="item-control" />;
}

function ItemText(props: ComponentProps<"span">) {
  return <RadioText {...props} data-scope="radio-group" data-part="item-text" />;
}

/** 項目のラベルの下に置く補足文。ItemControl の aria-describedby と結び付く */
function ItemDescription({ id, ...props }: ComponentProps<"span">) {
  return (
    <span
      {...props}
      id={useControlDescriptionId(id)}
      data-scope="radio-group"
      data-part="item-description"
    />
  );
}

export type RadioGroupItem<V extends string = string> = {
  label: ReactNode;
  value: V;
  /** ラベルの下に置く補足文 */
  description?: ReactNode;
  disabled?: boolean;
};

export type RadioGroupProps<V extends string = string> = Omit<
  RadioGroupRootProps,
  "children" | "value" | "defaultValue" | "onChange"
> & {
  items: MaybeSignal<readonly RadioGroupItem<V>[]>;
  /** グループの名前。Field の中では使わず、Field.Label を置く */
  label?: ReactNode;
  /** 選択中の値。どれも選択していないときは null */
  value?: MaybeSignal<NoInfer<V> | null | undefined>;
  defaultValue?: NoInfer<V>;
  /** 選択した radio の change イベント。値は event.target.value で読む */
  onChange?: (event: ChangeEvent<HTMLInputElement & { value: V }>) => void;
};

/** 標準の形の RadioGroup。並べ方や項目の中身を変える場合は、RadioGroup.Root から組み立てる */
function StandardRadioGroup<V extends string>({
  items,
  label,
  onChange,
  ...props
}: RadioGroupProps<V>) {
  return (
    // 値は items のどれかなので、change の値の型を絞れる
    <Root {...props} onChange={onChange as RadioGroupRootProps["onChange"]}>
      {label && <Label>{label}</Label>}
      <Dynamic>{() => read(items).map(({ label, value, description, disabled }) => (
        <Item key={value} value={value} disabled={disabled}>
          <ItemControl />
          <ItemText>{label}</ItemText>
          {description && <ItemDescription>{description}</ItemDescription>}
        </Item>
      ))}</Dynamic>
    </Root>
  );
}

export const RadioGroup = /* @__PURE__ */ Object.assign(StandardRadioGroup, {
  Root,
  Label,
  Item,
  ItemControl,
  ItemText,
  ItemDescription,
});
