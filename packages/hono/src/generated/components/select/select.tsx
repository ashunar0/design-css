/** @jsxImportSource hono/jsx */
// packages/react/src/components/select/select.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import * as select from "@zag-js/select";
import type { CollectionItem } from "@zag-js/select";
import { createContext, useContext, useId, useLayoutEffect, useRef } from "hono/jsx";
import { splitProps } from "@design-css/core/internal";
import { useFormReset } from "../../../lib/use-form-reset";
import { read, useComputed, useValue, useWatch, type MaybeSignal } from "../../../lib/state";
import { usePresence, type PresenceProps } from "../../lib/use-presence";
import { initialOption, Part, useMachine, type MachineProps, type PartProps } from "../../../lib/zag";
import { FieldContext, useArkFieldProps } from "../field-context";
import type { InputSize } from "../input";
import { useTopLayer } from "../top-layer";

// 動きは Zag.js、見た目は select.css・input.css・options.css。
// data-scope と data-part は Zag.js も付けるが、{...props} の後ろにも書く。
// 別の部品の asChild で包まれると、外側の data-scope が props で届き、CSS が当たらなくなるため
type RootContextValue = {
  /** Zag.js の状態を読む */
  api: () => select.Api;
  size?: InputSize;
  presence: ReturnType<typeof usePresence>;
};
const RootContext = createContext<RootContextValue | null>(null);
const ItemContext = createContext<select.ItemProps | null>(null);
const GroupIdContext = createContext("");

function useRoot() {
  const root = useContext(RootContext);
  if (!root) throw new Error("Select の部品は Select.Root の中に置く");
  return root;
}

function useItem() {
  const item = useContext(ItemContext);
  if (!item) throw new Error("Select.ItemText などは Select.Item の中に置く");
  return item;
}

type RootProps<T extends CollectionItem> = Omit<PartProps<"div">, keyof select.Props> &
  Omit<MachineProps<select.Props<T>>, "collection"> & {
    collection: MaybeSignal<select.Props<T>["collection"]>;
    size?: InputSize;
  } & PresenceProps;

function Root<T extends CollectionItem>({
  size,
  ref,
  value: valueProp,
  defaultValue,
  onValueChange,
  lazyMount,
  unmountOnExit,
  ...props
}: RootProps<T>) {
  const [ownValue, setOwnValue] = useValue(() => read(defaultValue) ?? []);
  const value = useComputed(() => read(valueProp) ?? ownValue());
  const rootRef = useRef<HTMLDivElement | null>(null);

  // <form action> の送信が終わると、React がフォームをリセットし、Zag.js が値を最初に戻す。
  // 送信に失敗したときに選択した値が消えるので、その間に届いた変更は無視する。
  // React がリセットするのは、useLayoutEffect の後片付けと登録の間
  const isCommitting = useRef(false);
  useLayoutEffect(() => {
    isCommitting.current = false;
    return () => {
      isCommitting.current = true;
    };
  });
  // 送信用の select を、表示と同じ選択にする。ブラウザは、選択肢が増減すると別の項目を選択し、
  // リセットすると最初の選択に戻す
  const syncElement = () => {
    const element = rootRef.current?.querySelector("select");
    if (!element) return;
    if (value().length === 0) element.selectedIndex = -1;
    else for (const option of element.options) option.selected = value().includes(option.value);
  };
  useWatch(() => read(props.collection), syncElement);
  useFormReset(() => rootRef.current?.querySelector("select") ?? null, syncElement, {
    formAction: true,
  });

  const { readonly, ...fieldProps } = useArkFieldProps(props, "trigger");
  const [machineProps, rootProps] = splitProps(
    select.splitProps,
    // 値は signal のこともあるので、useMachine が読む
    fieldProps as Partial<select.Props>,
  );
  const api = useMachine(select.machine, select.connect, () => ({
    ...machineProps,
    readonly,
    value: value(),
    onValueChange: (details: select.ValueChangeDetails) => {
      if (isCommitting.current) return;
      setOwnValue(details.value);
      onValueChange?.(details as select.ValueChangeDetails<T>);
    },
  }));

  const presence = usePresence(() => api().open, { lazyMount, unmountOnExit });

  return (
    <RootContext.Provider value={{ api, size, presence }}>
      <Part
        as="div"
        zag={() => api().getRootProps()}
        {...rootProps}
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        data-scope="select"
        data-part="root"
      />
    </RootContext.Provider>
  );
}

/** Field の中では使わず、Field.Label を置く */
function Label(props: PartProps<"label">) {
  const { api } = useRoot();
  return (
    <Part as="label" zag={() => api().getLabelProps()} {...props} data-scope="select" data-part="label" />
  );
}

function Control(props: PartProps<"div">) {
  const { api, size } = useRoot();
  return (
    <Part
      as="div"
      zag={() => api().getControlProps()}
      data-size={size}
      {...props}
      data-scope="select"
      data-part="control"
    />
  );
}

function Trigger(props: PartProps<"button">) {
  const { api, size } = useRoot();
  const describedBy = useContext(FieldContext)?.describedBy;
  return (
    <Part
      as="button"
      zag={() => api().getTriggerProps()}
      data-size={size}
      {...props}
      aria-describedby={
        computed(() => [describedBy?.(), props["aria-describedby"]].filter(Boolean).join(" ") || undefined)
      }
      data-scope="select"
      data-part="trigger"
    />
  );
}

/** 選択中の項目の名前。未選択なら placeholder を表示する */
function ValueText({
  placeholder,
  children,
  ...props
}: PartProps<"span"> & { placeholder?: string }) {
  const { api } = useRoot();
  return (
    <Part
      as="span"
      zag={() => api().getValueTextProps()}
      {...props}
      data-scope="select"
      data-part="value-text"
    >
      <Dynamic>{() => children || api().valueAsString || placeholder}</Dynamic>
    </Part>
  );
}

/** Trigger の中に置く。中身がなければ CSS が矢印を描く */
function Indicator(props: PartProps<"div">) {
  const { api } = useRoot();
  return (
    <Part
      as="div"
      zag={() => api().getIndicatorProps()}
      {...props}
      data-scope="select"
      data-part="indicator"
    />
  );
}

/** 選択を解除するボタン。Control の中の、Trigger の後ろに置く。中身がなければ CSS が × を描く */
function ClearTrigger(props: PartProps<"button">) {
  const { api } = useRoot();
  return (
    <Part
      as="button"
      zag={() => api().getClearTriggerProps()}
      aria-label="選択を解除"
      {...props}
      data-scope="select"
      data-part="clear-trigger"
    />
  );
}

/** 候補の一覧。書いた場所に置いたまま、開いている間だけ最前面に表示する */
function Content(props: PartProps<"div">) {
  const { api, presence } = useRoot();
  const { hidden, isMounted } = presence;
  const { ref, popover } = useTopLayer(() => api().open, { focus: true });
  if (!isMounted()) return null;
  return (
    <Part
      as="div"
      zag={() => api().getPositionerProps()}
      ref={ref}
      popover={popover}
      data-scope="select"
      data-part="positioner"
    >
      <Part
        as="div"
        zag={() => ({ ...api().getContentProps(), hidden: hidden() })}
        {...props}
        data-scope="select"
        data-part="content"
      />
    </Part>
  );
}

function ItemGroup({ id: idProp, ...props }: PartProps<"div">) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const { api } = useRoot();
  return (
    <GroupIdContext.Provider value={id}>
      <Part
        as="div"
        zag={() => api().getItemGroupProps({ id })}
        {...props}
        data-scope="select"
        data-part="item-group"
      />
    </GroupIdContext.Provider>
  );
}

function ItemGroupLabel(props: PartProps<"div">) {
  const { api } = useRoot();
  const htmlFor = useContext(GroupIdContext);
  return (
    <Part
      as="div"
      zag={() => api().getItemGroupLabelProps({ htmlFor })}
      {...props}
      data-scope="select"
      data-part="item-group-label"
    />
  );
}

function Item({ item, persistFocus, ...props }: PartProps<"div"> & select.ItemProps) {
  const itemProps = { item, persistFocus };
  const { api } = useRoot();
  return (
    <ItemContext.Provider value={itemProps}>
      <Part
        as="div"
        zag={() => api().getItemProps(itemProps)}
        {...props}
        data-scope="select"
        data-part="item"
      />
    </ItemContext.Provider>
  );
}

function ItemText(props: PartProps<"span">) {
  const { api } = useRoot();
  const item = useItem();
  return (
    <Part
      as="span"
      zag={() => api().getItemTextProps(item)}
      {...props}
      data-scope="select"
      data-part="item-text"
    />
  );
}

/** 選択中の印。中身がなければ CSS がチェックを描く */
function ItemIndicator(props: PartProps<"div">) {
  const { api } = useRoot();
  const item = useItem();
  return (
    <Part
      as="div"
      zag={() => api().getItemIndicatorProps(item)}
      {...props}
      data-scope="select"
      data-part="item-indicator"
    />
  );
}

/** フォームで送信する値を持つ、表示しない select。Root の中に置く */
function HiddenSelect(props: PartProps<"select">) {
  const { api } = useRoot();
  const isEmpty = useComputed(() => api().value.length === 0);
  const collection = useComputed(() => api().collection);
  const [initial] = useValue(() => api().value);
  return (
    <Part as="select" zag={() => api().getHiddenSelectProps()} {...props}>
      <Dynamic>{
        // oxlint-disable-next-line jsx-a11y/control-has-associated-label -- 未選択を表す。HiddenSelect は読み上げない
        () => isEmpty() && <option value="" />
      }</Dynamic>
      <Dynamic>{() => collection().items.map((item, index) => {
        const value = collection().getItemValue(item) ?? "";
        return (
          <option
            key={index}
            value={value}
            disabled={collection().getItemDisabled(item)}
            {...initialOption(initial().includes(value))}
          >
            {collection().stringifyItem(item)}
          </option>
        );
      })}</Dynamic>
    </Part>
  );
}

/** 候補の一覧を作る。Root の collection に渡す */
export const createListCollection = <T extends CollectionItem>(
  options: select.CollectionOptions<T>,
) => select.collection(options);

export type SelectItem<V extends string = string> =
  | V
  | { label: string; value: V; disabled?: boolean };

export type SelectProps<V extends string = string, Clearable extends boolean = false> = Omit<
  RootProps<CollectionItem>,
  "children" | "asChild" | "collection" | "multiple" | "value" | "defaultValue" | "onValueChange"
> & {
  /** 候補。文字列だけを書くと、名前と値が同じになる */
  items: MaybeSignal<readonly SelectItem<V>[]>;
  /** 選択中の値。未選択は null */
  value?: MaybeSignal<NoInfer<V> | null | undefined>;
  defaultValue?: NoInfer<V> | null;
  onValueChange?: (details: { value: Clearable extends true ? V | null : V }) => void;
  /** 未選択のときに表示する文 */
  placeholder?: string;
  /** 選択を解除するボタンを付ける */
  clearable?: Clearable;
  size?: InputSize;
};

const toValues = (value: string | null | undefined) =>
  value === undefined ? undefined : value === null ? [] : [value];

/**
 * 標準の形の Select。1 つだけ選択する。aria-* は、操作する要素（Trigger）に渡す。
 * 複数選択、グループ分け、項目の中身を変える場合は、Select.Root から組み立てる
 */
function StandardSelect<V extends string, Clearable extends boolean = false>({
  items,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  clearable,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  ...props
}: SelectProps<V, Clearable>) {
  const collection = useComputed(() =>
    createListCollection({
      items: read(items).map((item) =>
        typeof item === "string" ? { label: item, value: item } : item,
      ),
    }),
  );
  return (
    <Root
      {...props}
      collection={computed(() => collection())}
      value={computed(() => toValues(read(value)))}
      defaultValue={toValues(defaultValue)}
      onValueChange={({ value: [next = null] }) => {
        // 解除できない欄で未選択に戻るのは、フォームのリセットのときだけ。型に null がないので知らせない
        if (next !== null || clearable) onValueChange?.({ value: next as V });
      }}
    >
      <Control>
        <Trigger
          aria-label={ariaLabel}
          // 値を渡さないときは属性ごと省く。undefined を渡すと、Label との結び付けが消える
          {...(ariaLabelledBy && { "aria-labelledby": ariaLabelledBy })}
          aria-describedby={ariaDescribedBy}
        >
          <ValueText placeholder={placeholder} />
          <Indicator />
        </Trigger>
        {clearable && <ClearTrigger />}
      </Control>
      <Content>
        <Dynamic>{() => collection().items.map((item) => (
          <Item key={item.value} item={item}>
            <ItemText>{item.label}</ItemText>
            <ItemIndicator />
          </Item>
        ))}</Dynamic>
      </Content>
      <HiddenSelect />
    </Root>
  );
}

export const Select = /* @__PURE__ */ Object.assign(StandardSelect, {
  Root,
  Label,
  Control,
  Trigger,
  ValueText,
  Indicator,
  ClearTrigger,
  Content,
  ItemGroup,
  ItemGroupLabel,
  Item,
  ItemText,
  ItemIndicator,
  HiddenSelect,
});
