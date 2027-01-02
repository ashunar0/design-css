/** @jsxImportSource hono/jsx */
// packages/react/src/components/segment-group/segment-group.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { Dynamic } from "../../../lib/state";
import { createContext, useContext } from "hono/jsx";
import type { ChangeEvent, ComponentProps, ReactNode } from "../../../jsx";
import { read, type MaybeSignal } from "../../../lib/state";
import type { InputSize } from "../input";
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

// 見た目は segment-group.css。値と操作は、RadioGroup と同じく radio-base が受け持つ
const SizeContext = createContext<InputSize | undefined>(undefined);

export type SegmentGroupRootProps = Omit<RadioRootProps, "orientation"> & {
  size?: InputSize;
};

function Root({ size, ...props }: SegmentGroupRootProps) {
  return (
    <SizeContext.Provider value={size}>
      <RadioRoot {...props} data-scope="segment-group" data-part="root" />
    </SizeContext.Provider>
  );
}

/** Field の中では使わず、Field.Label を置く */
function Label(props: ComponentProps<"span">) {
  return <RadioLabel {...props} data-scope="segment-group" data-part="label" />;
}

/** 項目を並べる面。選択中の項目に重なる面は CSS が描く */
function Control(props: ComponentProps<"div">) {
  const size = useContext(SizeContext);
  return <div data-size={size} {...props} data-scope="segment-group" data-part="control" />;
}

function Item(props: RadioItemProps) {
  return <RadioItem {...props} data-scope="segment-group" data-part="item" />;
}

/** 選択を受け持つ radio。見えないまま項目の全体に重なる */
function ItemControl({ onChange, ...props }: RadioControlProps) {
  return (
    <RadioControl
      {...props}
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        onChange?.(event);
        // Safari は、矢印キーで選択した項目が隠れていても、スクロールしない
        (event.currentTarget as HTMLInputElement).scrollIntoView({ block: "nearest", inline: "nearest" });
      }}
      data-scope="segment-group"
      data-part="item-control"
    />
  );
}

function ItemText(props: ComponentProps<"span">) {
  return <RadioText {...props} data-scope="segment-group" data-part="item-text" />;
}

export type SegmentGroupItem<V extends string = string> = {
  label: ReactNode;
  value: V;
  disabled?: boolean;
};

export type SegmentGroupProps<V extends string = string> = Omit<
  SegmentGroupRootProps,
  "children" | "value" | "defaultValue" | "onChange"
> & {
  items: MaybeSignal<readonly SegmentGroupItem<V>[]>;
  /** グループの名前。Field の中では使わず、Field.Label を置く */
  label?: ReactNode;
  /** 選択中の値 */
  value?: MaybeSignal<NoInfer<V> | null | undefined>;
  defaultValue?: NoInfer<V>;
  /** 選択した radio の change イベント。値は event.target.value で読む */
  onChange?: (event: ChangeEvent<HTMLInputElement & { value: V }>) => void;
};

/** 標準の形の SegmentGroup。項目の中身を変える場合は、SegmentGroup.Root から組み立てる */
function StandardSegmentGroup<V extends string>({
  items,
  label,
  onChange,
  ...props
}: SegmentGroupProps<V>) {
  return (
    // 値は items のどれかなので、change の値の型を絞れる
    <Root {...props} onChange={onChange as SegmentGroupRootProps["onChange"]}>
      {label && <Label>{label}</Label>}
      <Control>
        <Dynamic>{() => read(items).map(({ label, value, disabled }) => (
          <Item key={value} value={value} disabled={disabled}>
            <ItemControl />
            <ItemText>{label}</ItemText>
          </Item>
        ))}</Dynamic>
      </Control>
    </Root>
  );
}

export const SegmentGroup = /* @__PURE__ */ Object.assign(StandardSegmentGroup, {
  Root,
  Label,
  Control,
  Item,
  ItemControl,
  ItemText,
});
