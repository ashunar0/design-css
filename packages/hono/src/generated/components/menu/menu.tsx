/** @jsxImportSource hono/jsx */
// packages/react/src/components/menu/menu.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import * as menu from "@zag-js/menu";
import { createContext, useContext, useId, useLayoutEffect, useRef } from "hono/jsx";
import { useEffect } from "../../../lib/effects";
import type { MouseEvent, ReactNode } from "../../../jsx";
import { createPortal } from "hono/jsx/dom";
import { rememberOpener, splitProps, takeOpener } from "@design-css/core/internal";
import {
  read,
  readProps,
  useWatch,
  type MaybeSignal,
  type MaybeSignalProps,
} from "../../../lib/state";
import { usePresence, type PresenceProps } from "../../lib/use-presence";
import { Part, useMachine, type MachineProps, type PartProps } from "../../../lib/zag";
import { useTopLayer } from "../top-layer";

// 動きは Zag.js、見た目は menu.css と options.css。
// data-scope と data-part を {...props} の後ろにも書く理由は select.tsx と同じ

type RootContextValue = {
  /** Zag.js の状態を読む */
  api: () => menu.Api;
  service: () => menu.Service;
  presence: ReturnType<typeof usePresence>;
  /** 入れ子のとき、外側のメニュー */
  parent: RootContextValue | null;
};
const RootContext = createContext<RootContextValue | null>(null);
/** 印と文字に渡す、項目の設定 */
const ItemContext = createContext<(() => menu.ItemProps | menu.OptionItemProps) | null>(null);
type RadioGroup = {
  value?: MaybeSignal<string | undefined>;
  onValueChange?: (details: { value: string }) => void;
};
const GroupContext = createContext<RadioGroup & { id: string }>({ id: "" });
/** 親のメニューの positioner。入れ子でなければ undefined、まだ描かれていなければ null */
const ParentPositionerContext = createContext<(() => HTMLElement | null) | undefined>(undefined);

function useRoot() {
  const root = useContext(RootContext);
  if (!root) throw new Error("Menu の部品は Menu.Root の中に置く");
  return root;
}

function useItem() {
  const item = useContext(ItemContext);
  if (!item) throw new Error("Menu.ItemText は Menu.Item などの中に置く");
  return item;
}

const connect = (service: menu.Service, normalize: Parameters<typeof menu.connect>[1]) => ({
  service,
  api: menu.connect(service, normalize) as menu.Api,
});

/** 要素は作らない。Menu.Content の中に置くと、入れ子のメニューになる */
function Root({
  lazyMount,
  unmountOnExit,
  children,
  ...props
}: MachineProps<menu.Props> & PresenceProps & { children?: ReactNode }) {
  const outer = useContext(RootContext);
  // 右クリックの範囲（ContextTrigger）の中に置いた別のメニューは、入れ子にしない
  const parent = useContext(ParentPositionerContext) === undefined ? null : outer;
  const machine = useMachine(menu.machine, connect, () => props);
  const api = () => machine().api;
  const service = () => machine().service;
  const presence = usePresence(() => api().open, { lazyMount, unmountOnExit });
  // 親と子を結び付けると、子を閉じたときに親へ戻り、項目を選択するとすべて閉じる
  useEffect(() => {
    if (!parent) return;
    parent.api().setChild(service());
    api().setParent(parent.service());
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- Zag.js に渡す関数は作り直されないので、最初に 1 回だけ結び付ける
  }, []);
  return (
    <RootContext.Provider value={{ api, service, presence, parent }}>
      {children}
    </RootContext.Provider>
  );
}

/** 見た目は持たない。asChild で Button を渡す */
function Trigger({ value, ...props }: PartProps<"button"> & menu.TriggerProps) {
  const { api, presence } = useRoot();
  const { isMounted } = presence;
  return (
    <Part
      as="button"
      zag={() => ({
        ...api().getTriggerProps({ value }),
        ...(isMounted() ? {} : { "aria-controls": undefined }),
      })}
      {...props}
    />
  );
}

/** 文字を入力する要素。ブラウザのメニューで貼り付けなどができるように、開かない */
const EDITABLE = "input, textarea, select, [contenteditable]:not([contenteditable=false])";

/**
 * 右クリックでメニューを開く範囲。Trigger の代わりに置く。タッチでは長押し、キーボードでは Shift+F10 などで開く。
 * 表の行のように範囲が複数ある場合は、value で区別し、Menu.Root の onTriggerValueChange で受け取る
 */
function ContextTrigger({ value, ...props }: PartProps<"div"> & menu.TriggerProps) {
  const { api } = useRoot();
  const zag = () => {
    // 文字の選択を止める指定。マウスでは選択できるように、menu.css でタッチのときだけ指定する
    const { style: _, onContextMenu, ...rest } = api().getContextTriggerProps({ value });
    return {
      ...rest,
      onContextMenu(event: MouseEvent<HTMLElement>) {
        // 中に別の範囲があれば、そちらだけを開く
        if (event.defaultPrevented) return;
        if (event.target instanceof Element && event.target.closest(EDITABLE)) return;
        // 閉じたときに戻る要素。Safari は、右クリックしたボタンやリンクにフォーカスを置かない
        const opener = takeOpener();
        const content = document.getElementById(api().getContentProps().id);
        // 項目から開いた Dialog を閉じたときは、menu が隠れているので、ここで覚えたものに戻る
        if (opener && content && !content.contains(opener)) rememberOpener(content, opener);
        onContextMenu(event);
        // ボタンの下に開くときの間隔を空けずに、左上をマウスの位置に合わせる
        api().reposition({ gutter: 0, arrowPadding: 0 });
      },
    };
  };
  return <Part as="div" zag={() => zag()} {...props} data-scope="menu" data-part="context-trigger" />;
}

/** メニューの面。書いた場所に置いたまま、開いている間だけ最前面に表示する */
function Content(props: PartProps<"div">): ReactNode {
  const { api, presence } = useRoot();
  const { hidden, isMounted } = presence;
  const parent = useContext(ParentPositionerContext);
  const { element, ref, popover } = useTopLayer(() => api().open, {
    focus: true,
  });
  const contentProps = () => {
    const zag = api().getContentProps();
    // 右クリックの範囲は名前にならない。範囲の中の文字が、すべて読み上げられてしまう
    return zag["aria-labelledby"]?.includes(":ctx-trigger")
      ? { ...zag, "aria-labelledby": undefined }
      : zag;
  };
  if (!isMounted()) return null;
  const positioner = (
    <Part
      as="div"
      zag={() => api().getPositionerProps()}
      ref={ref}
      popover={popover}
      data-scope="menu"
      data-part="positioner"
    >
      <ParentPositionerContext.Provider value={element}>
        <Part
          as="div"
          zag={() => ({ ...contentProps(), hidden: hidden() })}
          {...props}
          data-scope="menu"
          data-part="content"
        />
      </ParentPositionerContext.Provider>
    </Part>
  );
  if (!parent) return positioner;
  // 入れ子の面は、親の面の中ではなく隣に置く。中に置くと、閉じたときに Zag.js が
  // 「フォーカスは親の面の中にある」と判断し、親にフォーカスを戻さない
  const container = parent();
  return container && createPortal(positioner, container);
}

type ItemProps = Omit<PartProps<"div">, "onSelect"> &
  MaybeSignalProps<menu.ItemProps> & {
    /** この項目を選択したときに呼ぶ */
    onSelect?: () => void;
    /** 削除など、危険な操作。文字が赤くなる */
    tone?: "danger";
  };

function Item({ tone, onSelect, ...props }: ItemProps) {
  const { api } = useRoot();
  const [itemProps, elementProps] = splitProps(menu.splitItemProps, props as menu.ItemProps);
  const item = () => readProps<menu.ItemProps>(itemProps);
  const latest = useRef(onSelect);
  useLayoutEffect(() => {
    latest.current = onSelect;
  });
  useWatch(
    () => api().getItemState(item()).id,
    (id) => api().addItemListener({ id, onSelect: () => latest.current?.() }),
  );
  return (
    <ItemContext.Provider value={item}>
      <Part
        as="div"
        zag={() => api().getItemProps(item())}
        data-tone={tone}
        {...elementProps}
        data-scope="menu"
        data-part="item"
      />
    </ItemContext.Provider>
  );
}

/** 入れ子のメニューを開く項目。中の Menu.Root の直下に置く。右端の矢印は CSS が描く */
function TriggerItem(props: PartProps<"div">) {
  const { api, parent } = useRoot();
  if (!parent) throw new Error("Menu.TriggerItem は、入れ子の Menu.Root の中に置く");
  const item = () => ({ value: api().getTriggerProps().id! });
  return (
    <ItemContext.Provider value={item}>
      <Part
        as="div"
        zag={() => parent.api().getTriggerItemProps(api())}
        {...props}
        data-scope="menu"
        data-part="trigger-item"
      />
    </ItemContext.Provider>
  );
}

function ItemText(props: PartProps<"div">) {
  const { api } = useRoot();
  const item = useItem();
  return (
    <Part
      as="div"
      zag={() => api().getItemTextProps(item())}
      {...props}
      data-scope="menu"
      data-part="item-text"
    />
  );
}

/** チェックボックスかラジオの項目。先頭に、選択中の印を置く */
function OptionItem({
  option,
  children,
  ...props
}: PartProps<"div"> & { option: () => menu.OptionItemProps }) {
  const { api } = useRoot();
  return (
    <Part
      as="div"
      zag={() => api().getOptionItemProps(option())}
      {...props}
      data-scope="menu"
      data-part="item"
    >
      <Part
        as="div"
        zag={() => api().getItemIndicatorProps(option())}
        data-scope="menu"
        data-part="item-indicator"
      />
      <ItemContext.Provider value={option}>{children}</ItemContext.Provider>
    </Part>
  );
}

function CheckboxItem(
  props: PartProps<"div"> & MaybeSignalProps<Omit<menu.OptionItemProps, "type">>,
) {
  const [optionProps, elementProps] = splitProps(
    menu.splitOptionItemProps,
    props as menu.OptionItemProps,
  );
  return (
    <OptionItem
      {...elementProps}
      option={() => ({
        ...readProps<menu.OptionItemProps>(optionProps),
        type: "checkbox",
      })}
    />
  );
}

/** RadioItemGroup の中に置く */
function RadioItem(props: PartProps<"div"> & MaybeSignalProps<menu.ItemProps>) {
  const group = useContext(GroupContext);
  const [itemProps, elementProps] = splitProps(menu.splitItemProps, props as menu.ItemProps);
  return (
    <OptionItem
      {...elementProps}
      option={() => {
        const item = readProps<menu.ItemProps>(itemProps);
        return {
          ...item,
          type: "radio",
          checked: read(group.value) === item.value,
          onCheckedChange: () => group.onValueChange?.({ value: item.value }),
        };
      }}
    />
  );
}

function RadioItemGroup({
  id: idProp,
  value,
  onValueChange,
  ...props
}: PartProps<"div"> & RadioGroup) {
  const { api } = useRoot();
  const generatedId = useId();
  const id = idProp ?? generatedId;
  return (
    <GroupContext.Provider value={{ id, value, onValueChange }}>
      <Part
        as="div"
        zag={() => api().getItemGroupProps({ id })}
        {...props}
        data-scope="menu"
        data-part="item-group"
      />
    </GroupContext.Provider>
  );
}

function ItemGroup(props: PartProps<"div">) {
  return <RadioItemGroup {...props} />;
}

function ItemGroupLabel(props: PartProps<"div">) {
  const { api } = useRoot();
  const htmlFor = useContext(GroupContext).id;
  return (
    <Part
      as="div"
      zag={() => api().getItemGroupLabelProps({ htmlFor })}
      {...props}
      data-scope="menu"
      data-part="item-group-label"
    />
  );
}

function Separator(props: PartProps<"hr">) {
  const { api } = useRoot();
  return (
    <Part
      as="hr"
      zag={() => api().getSeparatorProps()}
      {...props}
      data-scope="menu"
      data-part="separator"
    />
  );
}

export const Menu = {
  Root,
  Trigger,
  ContextTrigger,
  Content,
  Item,
  TriggerItem,
  ItemText,
  CheckboxItem,
  RadioItem,
  RadioItemGroup,
  ItemGroup,
  ItemGroupLabel,
  Separator,
};
