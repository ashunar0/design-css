/** @jsxImportSource hono/jsx */
// packages/react/src/components/combobox/combobox.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import * as combobox from "@zag-js/combobox";
import type { CollectionItem } from "@zag-js/combobox";
import { createContext, useContext, useId, useRef } from "hono/jsx";
import type { ChangeEvent, FocusEvent, KeyboardEvent, MouseEvent } from "../../../jsx";
import { isComposing } from "@design-css/core/functions";
import {
  read,
  useComputed,
  useComputedList,
  useValue,
  useWatch,
  type MaybeSignal,
} from "../../../lib/state";
import { splitProps } from "@design-css/core/internal";
import { useFormReset } from "../../../lib/use-form-reset";
import { usePresence, type PresenceProps } from "../../lib/use-presence";
import { Part, useMachine, type MachineProps, type PartProps } from "../../../lib/zag";
import { FieldContext, joinIds, useArkFieldProps } from "../field-context";
import type { InputSize } from "../input";
import { Tag } from "../tag";
import { useTopLayer } from "../top-layer";

// 動きは Zag.js、見た目は combobox.css・select.css・input.css・options.css。
// data-scope と data-part を {...props} の後ろにも書く理由は select.tsx と同じ
type RootContextValue = {
  /** Zag.js の状態を読む */
  api: () => combobox.Api;
  size?: InputSize;
  presence: ReturnType<typeof usePresence>;
  /** 使う側が Root に渡した値を読む */
  form: () => {
    name?: string;
    form?: string;
    allowCustomValue?: boolean;
    readonly?: boolean;
  };
  /** 入力欄を離れたときに、移った先が一覧の外なら閉じる */
  closeOnLeave: (next: EventTarget | null) => void;
};
const RootContext = createContext<RootContextValue | null>(null);
const ItemContext = createContext<combobox.ItemProps | null>(null);
const GroupIdContext = createContext("");

function useRoot() {
  const root = useContext(RootContext);
  if (!root) throw new Error("Combobox の部品は Combobox.Root の中に置く");
  return root;
}

function useItem() {
  const item = useContext(ItemContext);
  if (!item) throw new Error("Combobox.ItemText などは Combobox.Item の中に置く");
  return item;
}

const translations: combobox.Props["translations"] = {
  triggerLabel: "候補を表示",
  clearTriggerLabel: "選択を解除",
  // ここから下は読み上げだけ
  resultsCount: (count) => `候補 ${count} 件`,
  noResults: "該当する候補がありません",
  loading: "読み込み中",
  highlightedItem: ({ label, selected }) => (selected ? `${label}、選択中` : label),
};

const connect = (
  service: combobox.Service<CollectionItem>,
  normalize: Parameters<typeof combobox.connect>[1],
) => ({ service, api: combobox.connect(service, normalize) as combobox.Api });

type RootProps<T extends CollectionItem> = Omit<PartProps<"div">, keyof combobox.Props> &
  Omit<MachineProps<combobox.Props<T>>, "collection"> & {
    collection: MaybeSignal<combobox.Props<T>["collection"]>;
    size?: InputSize;
  } & PresenceProps;

/**
 * 入力した文字で候補を絞り込んで選択する欄。絞り込みは useComboboxCollection を使う。
 * フォームでは、Select と同じく、選択した項目の value を name で送信する。
 * allowCustomValue のときは、候補にない文字も入力できるので、入力欄の文字を送信する
 */
function Root<T extends CollectionItem>({
  size,
  lazyMount,
  unmountOnExit,
  ...props
}: RootProps<T>) {
  const { readonly, ...fieldProps } = useArkFieldProps(props, "input");
  const [machineProps, rootProps] = splitProps(
    combobox.splitProps,
    // 値は signal のこともあるので、useMachine が読む
    fieldProps as Partial<combobox.Props>,
  );
  const { name, form, allowCustomValue } = props;
  const machine = useMachine(combobox.machine, connect, () => ({
    openOnClick: true,
    inputBehavior: "autohighlight" as const,
    ...machineProps,
    readonly,
    name: read(allowCustomValue) ? name : undefined,
    translations: { ...translations, ...read(props.translations) },
  }));
  const api = () => machine().api;
  // クリックや ↓ で開くと、Zag.js は、選択中の候補を次のフレームで強調する。その前に入力すると、絞り込みで
  // なくなった候補があとから強調され、Enter で選択できない。一覧の変化を伝え直すと、Zag.js が先頭を強調する
  useWatch(
    () => {
      const { open, highlightedValue, collection } = api();
      return open && highlightedValue && !collection.has(highlightedValue)
        ? highlightedValue
        : null;
    },
    (removed) => {
      if (removed) machine().service.send({ type: "CHILDREN_CHANGE" });
    },
  );
  // 値が決まったあとで候補が届いた場合や、選択中の候補の名前が変わった場合。Zag.js は、値が変わったときだけ
  // 入力欄に名前を入れる。開いている間は、入力の途中の文字を消さないように、閉じたときの処理に任せる
  const closedName = () => {
    const { open, multiple, value, collection } = api();
    return open || multiple ? "" : collection.stringifyMany(value);
  };
  useWatch(closedName, () => {
    // 呼ばれるまでの間に開いて入力していることがあるので、読み直す
    const name = closedName();
    if (name && name !== api().inputValue && !read(allowCustomValue)) api().syncSelectedItems();
  });
  const presence = usePresence(() => api().open, { lazyMount, unmountOnExit });
  const closeOnLeave = (next: EventTarget | null) => {
    const { service } = machine();
    const { getContentProps, getTriggerProps, getClearTriggerProps } = api();
    // 一覧と、欄の中のボタンに移った場合は閉じない。Zag.js の標準と同じ
    const isInside = [getContentProps, getTriggerProps, getClearTriggerProps]
      .map((getProps) => service.scope.getById(getProps().id!))
      .some((element) => element?.contains(next as Node | null));
    if (isInside) return;
    // 使う側が open を管理しているとき、Zag.js は、最後に受け取った指示を見て、フォーカスを入力欄に戻すかを決める。
    // このあとに Zag.js が送る INPUT.BLUR が最後になると、移った先から戻ってしまうので、その次に送る
    queueMicrotask(() =>
      service.send({
        type: "LAYER.INTERACT_OUTSIDE",
        src: "interact-outside",
        restoreFocus: false,
      }),
    );
  };
  const formProps = () => ({
    name: read(name),
    form: read(form),
    allowCustomValue: read(allowCustomValue),
    readonly: read(readonly),
  });
  return (
    <RootContext.Provider value={{ api, size, presence, form: formProps, closeOnLeave }}>
      <Part
        as="div"
        zag={() => api().getRootProps()}
        {...rootProps}
        data-scope="combobox"
        data-part="root"
      />
    </RootContext.Provider>
  );
}

/** Field の中では使わず、Field.Label を置く */
function Label(props: PartProps<"label">) {
  const { api } = useRoot();
  return (
    <Part
      as="label"
      zag={() => api().getLabelProps()}
      {...props}
      data-scope="combobox"
      data-part="label"
    />
  );
}

function Control({ onClick, ...props }: PartProps<"div">) {
  const { api, size } = useRoot();
  return (
    <Part
      as="div"
      zag={() => api().getControlProps()}
      data-size={size}
      {...props}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        // Tag を並べたときは、枠の中の空いている場所を押しても入力を始められるようにする
        if (event.target === (event.currentTarget as HTMLDivElement)) api().focus();
      }}
      data-scope="combobox"
      data-part="control"
    />
  );
}

/** 選択した項目を枠の中に並べる */
function Tags() {
  const { api, form } = useRoot();
  const items = useComputedList(() => api().selectedItems);
  const collection = useComputed(() => api().collection);
  const canRemove = useComputed(() => !api().disabled && !form().readonly);
  return (
    <>
      <Dynamic>{() => items().map((item) => {
        const value = collection().getItemValue(item)!;
        const label = collection().stringifyItem(item);
        return (
          <Tag.Root key={value}>
            {label}
            {canRemove() && (
              <Tag.Remove
                aria-label={`「${label}」を外す`}
                onClick={() => {
                  api().clearValue(value);
                  // 押したボタンがなくなるので、入力欄にフォーカスを移す
                  api().focus();
                }}
              />
            )}
          </Tag.Root>
        );
      })}</Dynamic>
    </>
  );
}

/** フォームで送信する値。allowCustomValue では、入力欄が送信する */
function HiddenInputs() {
  const { api, form } = useRoot();
  const values = useComputedList(() => {
    const { name, allowCustomValue } = form();
    return name && !allowCustomValue ? api().value : [];
  });
  const isDisabled = useComputed(() => api().disabled);
  return (
    <>
      <Dynamic>{() => values().map((value) => (
        <input
          key={value}
          type="hidden"
          name={form().name}
          form={form().form}
          value={value}
          disabled={isDisabled()}
        />
      ))}</Dynamic>
    </>
  );
}

/** 入力欄。フォームで送信する値も、ここで一緒に描く */
function Input({
  tags = false,
  placeholder,
  ref,
  onClickCapture,
  onChange,
  onKeyDown,
  onBlur,
  ...props
}: PartProps<"input"> & {
  /** 複数選択で、選択した項目を枠の中に Tag で並べる */
  tags?: boolean;
}) {
  const { api, size, form, closeOnLeave } = useRoot();
  const allowsCustomValue = () => form().allowCustomValue;
  const describedBy = useContext(FieldContext)?.describedBy;
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Zag.js の Combobox はフォームのリセットに対応していないので、最初の値に戻す
  const [initial] = useValue(() => ({
    value: api().value,
    inputValue: api().inputValue,
  }));
  useFormReset(
    () => inputRef.current,
    () => {
      api().setValue(initial().value);
      // React 用の Zag.js は、setValue による文字の変更をあとから反映する。続けて呼ぶと、空文字で上書きされる
      if (allowsCustomValue()) setTimeout(() => api().setInputValue(initial().inputValue));
    },
  );

  // ↓・↑ で開いたとき、Zag.js は次のフレームで候補を強調する。その前の Enter は、強調がないのでフォームを送信する
  const isOpening = useRef(false);
  const waitForHighlight = () => {
    isOpening.current = true;
    requestAnimationFrame(() => {
      isOpening.current = false;
    });
  };

  // 候補にない文字が残っていると、選択したように見えるのに、何も送信されない。
  // 一覧を開いている間は Zag.js が戻す
  const text = () => (api().multiple ? "" : api().valueAsString);
  const hasUnmatchedText = () => !api().open && !allowsCustomValue() && api().inputValue !== text();

  // Zag.js は、一覧を開いてから数フレームたつまで、ほかの欄へのフォーカスの移動を検知しない。
  // 入力してすぐ Tab を押すと一覧が開いたまま残り、次の欄に重なるので、欄を離れたときに閉じる
  const isTabbing = useRef(false);
  // Safari は、標準ではボタンにも移るときに Option+Tab を使う。Firefox では移らず、Windows では
  // ウィンドウの切り替えになるので、キーを押したときではなく、ほかの要素に移ったときに選択する
  const selectsOnLeave = useRef(false);

  // 文字を入力したあとの Tab で、強調表示中の候補を選択する。選択しないと、入力した文字が消える
  const selectOnTab = () => {
    const { highlightedValue, inputValue } = api();
    // 候補にない文字を許可する欄では、入力した文字をそのまま使う
    if (!api().open || !highlightedValue || allowsCustomValue()) return;
    if (!inputValue || inputValue === text()) return;
    // 複数選択では、選択済みの候補を選択し直すと外れる
    if (!api().value.includes(highlightedValue)) api().selectValue(highlightedValue);
  };

  return (
    <>
      {tags && <Tags />}
      <Part
        as="input"
        zag={() => ({
          ...api().getInputProps(),
          // Tag の後ろに残すと、その分の幅が必要になり、空の行が増える
          placeholder: tags && api().hasSelectedItems ? undefined : read(placeholder),
          // 複数選択では、選択するたびに入力欄が空になる。required のままだと、選択していても送信できない
          ...(api().multiple && api().hasSelectedItems ? { required: false } : {}),
        })}
        data-size={size}
        {...props}
        aria-describedby={computed(() => joinIds(describedBy?.(), props["aria-describedby"]))}
        ref={(node) => {
          inputRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        onClickCapture={(event: MouseEvent<HTMLInputElement>) => {
          onClickCapture?.(event);
          // ラベルを押したときも入力欄の click が起きる。Select と同じく、フォーカスだけを移し、一覧は開かない
          const { left, right, top, bottom } = (event.currentTarget as HTMLInputElement).getBoundingClientRect();
          const { clientX: x, clientY: y } = event;
          if (x < left || x > right || y < top || y > bottom) event.preventDefault();
        }}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          onChange?.(event);
          // 文字をすべて消したら選択も解除する。Zag.js の標準では、欄を離れたときに前の値に戻る
          if (!api().multiple && (event.currentTarget as HTMLInputElement).value === "") api().setValue([]);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          onKeyDown?.(event);
          isTabbing.current = event.key === "Tab";
          selectsOnLeave.current = false;
          if (event.defaultPrevented || isComposing(event)) return;
          if (event.key === "Tab") {
            if (event.shiftKey || event.ctrlKey || event.metaKey) return;
            if (!event.altKey) return selectOnTab();
            selectsOnLeave.current = true;
            // Tab での移動は、この処理のすぐあとに起きる。移らなかったときに残すと、次に外側を押したときに選択してしまう
            setTimeout(() => {
              selectsOnLeave.current = false;
            });
            return;
          }
          if (/^Arrow(Down|Up)$/.test(event.key) && !api().open) waitForHighlight();
          if (event.key === "Enter" && isOpening.current) return event.preventDefault();
          if (event.key !== "Enter" || !hasUnmatchedText()) return;
          event.preventDefault();
          api().setInputValue(text());
        }}
        onBlur={(event: FocusEvent<HTMLInputElement>) => {
          onBlur?.(event);
          if (selectsOnLeave.current && event.relatedTarget) selectOnTab();
          selectsOnLeave.current = false;
          if (isTabbing.current) closeOnLeave(event.relatedTarget);
          isTabbing.current = false;
          if (hasUnmatchedText()) api().setInputValue(text());
        }}
        data-scope="combobox"
        data-part="input"
      />
      <HiddenInputs />
    </>
  );
}

/** 候補の一覧を開閉するボタン。Input の後ろに置く。中身がなければ CSS が矢印を描く */
function Trigger({ focusable, ...props }: PartProps<"button"> & combobox.TriggerProps) {
  const { api } = useRoot();
  return (
    <Part
      as="button"
      zag={() => api().getTriggerProps({ focusable })}
      {...props}
      data-scope="combobox"
      data-part="trigger"
    />
  );
}

/** 選択を解除するボタン。Input の後ろに置く。中身がなければ CSS が × を描く */
function ClearTrigger(props: PartProps<"button">) {
  const { api } = useRoot();
  return (
    <Part
      as="button"
      zag={() => api().getClearTriggerProps()}
      {...props}
      data-scope="combobox"
      data-part="clear-trigger"
    />
  );
}

/** 候補の一覧。書いた場所に置いたまま、開いている間だけ最前面に表示する */
function Content(props: PartProps<"div">) {
  const { api, presence } = useRoot();
  const { hidden, isMounted } = presence;
  const { ref, popover } = useTopLayer(() => api().open);
  if (!isMounted()) return null;
  return (
    <Part
      as="div"
      zag={() => api().getPositionerProps()}
      ref={ref}
      popover={popover}
      data-scope="combobox"
      data-part="positioner"
    >
      <Part
        as="div"
        zag={() => ({ ...api().getContentProps(), hidden: hidden() })}
        {...props}
        data-scope="combobox"
        data-part="content"
      />
    </Part>
  );
}

/** 候補がないときだけ表示する文。Content の中に置く */
function Empty({ children = "該当する候補がありません", ...props }: PartProps<"div">) {
  const { api } = useRoot();
  const isEmpty = useComputed(() => api().collection.size === 0);
  if (!isEmpty()) return null;
  return (
    <Part as="div" zag={{}} {...props} role="presentation" data-scope="combobox" data-part="empty">
      {children}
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
        data-scope="combobox"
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
      data-scope="combobox"
      data-part="item-group-label"
    />
  );
}

function Item({ item, persistFocus, ...props }: PartProps<"div"> & combobox.ItemProps) {
  const itemProps = { item, persistFocus };
  const { api } = useRoot();
  return (
    <ItemContext.Provider value={itemProps}>
      <Part
        as="div"
        zag={() => api().getItemProps(itemProps)}
        {...props}
        data-scope="combobox"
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
      data-scope="combobox"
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
      data-scope="combobox"
      data-part="item-indicator"
    />
  );
}

export const Combobox = {
  Root,
  Label,
  Control,
  Input,
  Trigger,
  ClearTrigger,
  Content,
  Empty,
  ItemGroup,
  ItemGroupLabel,
  Item,
  ItemText,
  ItemIndicator,
};

export * from "./use-combobox-collection";
