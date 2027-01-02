/** @jsxImportSource hono/jsx */
// packages/react/src/components/radio-base/radio-base.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { createContext, useContext, useId, useLayoutEffect, useRef } from "hono/jsx";
import type { ChangeEvent, ComponentProps } from "../../../jsx";
import { read, useAttribute, useComputed, useValue, type MaybeSignal } from "../../../lib/state";
import {
  afterChange,
  ControlTextContext,
  FieldContext,
  useControlLabelId,
  useControlText,
  useCheckedRef,
  useControlTextProps,
  useFieldReadOnly,
  joinIds,
} from "../field-context";
import { undoToggle } from "@design-css/core/internal";

// RadioGroup と SegmentGroup に共通の、素の <input type="radio"> の土台。data-scope と data-part は、それぞれの部品が渡す。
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

export type RadioRootProps = Omit<ComponentProps<"div">, "onChange" | "defaultValue"> & {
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

/** 項目のまとまり。data-scope と data-part は部品が渡す */
export function RadioRoot({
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
}: RadioRootProps) {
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
    const root = input.closest('[role="radiogroup"]');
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
export function RadioLabel({ id: idProp, ...props }: ComponentProps<"span">) {
  const { setLabelId } = useContext(RootContext);
  const generatedId = useId();
  const id = idProp ?? generatedId;
  useLayoutEffect(() => {
    setLabelId?.(id);
    return () => setLabelId?.(undefined);
  }, [setLabelId, id]);
  return <span {...props} id={id} />;
}

export type RadioItemProps = ComponentProps<"label"> & {
  value: string;
  disabled?: MaybeSignal<boolean | undefined>;
};

/** <label> なので、中の RadioControl と RadioText は id なしで結び付く */
export function RadioItem({ value, disabled, ...props }: RadioItemProps) {
  return (
    <ItemContext.Provider value={{ value, disabled }}>
      <ControlTextContext.Provider value={useControlText()}>
        {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- 入力欄は使う側が置く */}
        <label {...props} />
      </ControlTextContext.Provider>
    </ItemContext.Provider>
  );
}

export type RadioControlProps = Omit<
  ComponentProps<"input">,
  "type" | "size" | "name" | "value" | "checked" | "defaultChecked"
>;

export function RadioControl({
  disabled,
  onClick,
  onChange,
  onKeyDown,
  ref,
  ...props
}: RadioControlProps) {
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
    />
  );
}

export function RadioText({ id, ...props }: ComponentProps<"span">) {
  return <span {...props} id={useControlLabelId(id)} />;
}
