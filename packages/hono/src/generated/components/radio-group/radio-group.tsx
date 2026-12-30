/** @jsxImportSource hono/jsx */
// packages/react/src/components/radio-group/radio-group.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { createContext, useContext, useId, useLayoutEffect, useRef } from "hono/jsx";
import type { ChangeEvent, ComponentProps, ReactNode } from "../../../jsx";
import { read, useAttribute, useComputed, useValue, type MaybeSignal } from "../../../lib/state";
import {
  afterChange,
  ControlTextContext,
  FieldContext,
  useControlDescriptionId,
  useControlLabelId,
  useControlText,
  useCheckedRef,
  useControlTextProps,
  useFieldReadOnly,
  joinIds,
} from "../field-context";
import { undoToggle } from "@design-css/core/internal";

// 見た目は radio-group.css と choice.css が素の <input type="radio"> に当てる。状態は :checked などの疑似クラスで見る。
// 1 つだけ選択できることと矢印キーの移動は、同じ name の radio としてブラウザに任せる
type RootContextValue = {
  name?: string;
  value?: MaybeSignal<string | null | undefined>;
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  /** すべての項目の表示を、今の value に合わせる */
  sync?: (input: HTMLInputElement) => void;
  disabled?: () => boolean | undefined;
  readonly?: () => boolean | undefined;
  required?: () => boolean | undefined;
  /** Field のエラーの文。VoiceOver（iOS）はグループの説明を読み上げないので、各項目にも付ける */
  errorId?: () => string | undefined;
  setLabelId?: (id: string | undefined) => void;
};
const RootContext = createContext<RootContextValue>({});
const ItemContext = createContext<{
  value?: string;
  disabled?: MaybeSignal<boolean | undefined>;
}>({});

export type RadioGroupRootProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue"> & {
  /** フォームで送信する名前。省略すると自動で付け、その名前で送信される */
  name?: string;
  /** 選択中の値。どれも選択していないときは null */
  value?: MaybeSignal<string | null | undefined>;
  defaultValue?: string;
  /** 選択した radio の change イベント。値は event.target.value で読む */
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  disabled?: MaybeSignal<boolean | undefined>;
  invalid?: MaybeSignal<boolean | undefined>;
  readonly?: MaybeSignal<boolean | undefined>;
  required?: MaybeSignal<boolean | undefined>;
  orientation?: "horizontal" | "vertical";
};

function Root({
  name,
  value,
  defaultValue,
  onChange,
  disabled: disabledProp,
  invalid: invalidProp,
  readonly: readOnlyProp,
  required: requiredProp,
  orientation,
  "aria-describedby": describedBy,
  ...props
}: RadioGroupRootProps) {
  const field = useContext(FieldContext);
  const generatedName = useId();
  const { hasLabel, describedBy: fieldDescribedBy } = field ?? {};
  const [labelId, setLabelId] = useValue<string | undefined>(undefined);
  const latest = useRef(value);
  useLayoutEffect(() => {
    latest.current = value;
  });
  const sync = (input: HTMLInputElement) => {
    const current = read(latest.current);
    if (current === undefined) return;
    const root = input.closest('[data-scope="radio-group"][data-part="root"]');
    for (const radio of root?.querySelectorAll<HTMLInputElement>("input") ?? [])
      if (radio.type === "radio" && radio.name === input.name)
        radio.checked = radio.value === current;
  };
  const disabled = useComputed(() => read(disabledProp) ?? field?.disabled());
  const invalid = useComputed(() => read(invalidProp) ?? field?.invalid());
  const readonly = useFieldReadOnly(readOnlyProp);
  const required = useComputed(() => read(requiredProp) ?? field?.required());
  const group = (
    <div
      role="radiogroup"
      aria-orientation={orientation}
      aria-disabled={computed(() => disabled() ? "true" : undefined)}
      aria-invalid={computed(() => invalid() ? "true" : undefined)}
      aria-readonly={computed(() => readonly() ? "true" : undefined)}
      aria-required={computed(() => required() ? "true" : undefined)}
      aria-labelledby={
        computed(() => props["aria-label"] ? undefined : joinIds(hasLabel?.() && field?.labelId, labelId()))
      }
      aria-describedby={computed(() => joinIds(fieldDescribedBy?.(), describedBy))}
      {...props}
      data-scope="radio-group"
      data-part="root"
    />
  );
  return (
    <RootContext.Provider
      value={{
        name: name ?? generatedName,
        value,
        defaultValue,
        onChange,
        sync,
        disabled,
        readonly,
        required,
        errorId: field?.errorId,
        setLabelId,
      }}
    >
      {/* Field の id は 1 つの入力欄のものなので、複数の radio には渡さない */}
      {field ? (
        <FieldContext.Provider value={{ ...field, controlId: undefined }}>
          {group}
        </FieldContext.Provider>
      ) : (
        group
      )}
    </RootContext.Provider>
  );
}

/** Field の中では使わず、Field.Label を置く */
function Label({ id: idProp, ...props }: ComponentProps<"span">) {
  const { setLabelId } = useContext(RootContext);
  const generatedId = useId();
  const id = idProp ?? generatedId;
  useLayoutEffect(() => {
    setLabelId?.(id);
    return () => setLabelId?.(undefined);
  }, [setLabelId, id]);
  return <span {...props} id={id} data-scope="radio-group" data-part="label" />;
}

// <label> なので、中の ItemControl と ItemText は id なしで結び付く
function Item({
  value,
  disabled,
  ...props
}: ComponentProps<"label"> & {
  value: string;
  disabled?: MaybeSignal<boolean | undefined>;
}) {
  return (
    <ItemContext.Provider value={{ value, disabled }}>
      <ControlTextContext.Provider value={useControlText()}>
        {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- 入力欄は使う側が置く */}
        <label {...props} data-scope="radio-group" data-part="item" />
      </ControlTextContext.Provider>
    </ItemContext.Provider>
  );
}

type ItemControlProps = Omit<
  ComponentProps<"input">,
  "type" | "size" | "name" | "value" | "checked" | "defaultChecked"
>;

function ItemControl({ disabled, onClick, onChange, onKeyDown, ref, ...props }: ItemControlProps) {
  const group = useContext(RootContext);
  const { required, errorId, disabled: groupDisabled } = group;
  const item = useContext(ItemContext);
  const isChecked = useAttribute(() => read(group.value) === item.value);
  const checked = group.value !== undefined ? isChecked : undefined;
  const inputProps = useControlTextProps({
    ...props,
    "aria-describedby": useAttribute(() => joinIds(errorId?.(), props["aria-describedby"])),
  });
  return (
    <input
      required={computed(() => required?.())}
      {...inputProps}
      ref={useCheckedRef(checked, ref).ref}
      type="radio"
      name={group.name}
      value={item.value}
      disabled={computed(() => read(disabled) || read(item.disabled) || groupDisabled?.())}
      // 指定があるものだけを渡す（checked と defaultChecked の両方は渡せない）
      {...(checked !== undefined
        ? { checked }
        : group.defaultValue !== undefined
          ? { checked: group.defaultValue === item.value }
          : {})}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        // Firefox は、矢印キーで移った先の click を断ると、元の選択も外す
        if (group.readonly?.() && event.key.startsWith("Arrow")) event.preventDefault();
      }}
      onClick={(event) => {
        onClick?.(event);
        if (group.readonly?.()) event.preventDefault();
      }}
      onChange={(event) => {
        if (group.readonly?.()) return undoToggle(event);
        const input = (event.currentTarget as HTMLElementTagNameMap["input"]);
        onChange?.(event);
        group.onChange?.(event);
        // 使う側が値を変えなければ、元の選択に戻す。React は自分で戻すが、Hono は戻さない
        afterChange(() => group.sync?.(input));
      }}
      data-scope="radio-group"
      data-part="item-control"
    />
  );
}

function ItemText({ id, ...props }: ComponentProps<"span">) {
  return (
    <span {...props} id={useControlLabelId(id)} data-scope="radio-group" data-part="item-text" />
  );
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
