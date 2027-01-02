/** @jsxImportSource hono/jsx */
// packages/react/src/components/command/command.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { createContext, useContext, useId, useLayoutEffect, useRef, useState } from "hono/jsx";
import type { ChangeEvent, ComponentProps, KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from "../../../jsx";
import { createCommandBehavior, type CommandBehavior } from "@design-css/core/internal";
import { Slot } from "../../lib/slot";
import {
  read,
  useAttribute,
  useComputed,
  useControllable,
  useValue,
  useWatch,
  type MaybeSignal,
} from "../../../lib/state";
import { useTextValue } from "../../../lib/use-text-value";
import { Spinner } from "../spinner";

// 素の入力欄と一覧で作る。フォーカスは入力欄に置いたまま、操作の対象を aria-activedescendant で伝える。
// 動きは command-behavior.ts、項目の見た目は options.css
type CommandContextValue = {
  id: string;
  behavior: CommandBehavior;
  /** 入力した文字を読む */
  inputValue: () => string;
  setInputValue: (next: string) => void;
  /** 操作の対象になっている項目の id を読む */
  highlighted: () => string;
  /** 項目が 1 つもないかを読む */
  isEmpty: () => boolean;
  isLoading: () => boolean;
  onSelect?: (details: { value: string }) => void;
};

const CommandContext = createContext<CommandContextValue | null>(null);

function useCommand() {
  const context = useContext(CommandContext);
  if (!context) throw new Error("Command の部品は Command.Root の中に置く");
  return context;
}

type RootProps = Omit<ComponentProps<"div">, "onSelect"> & {
  /** 入力した文字 */
  inputValue?: MaybeSignal<string | undefined>;
  defaultInputValue?: string;
  onInputValueChange?: (details: { inputValue: string }) => void;
  /** 項目を選択したときに呼ぶ。Dialog の中では、ここで Dialog を閉じる */
  onSelect?: (details: { value: string }) => void;
  /** サーバーで検索している間など。項目がまだなければ「読み込み中」と表示する */
  loading?: MaybeSignal<boolean | undefined>;
};

function Root({
  id: idProp,
  inputValue: inputValueProp,
  defaultInputValue = "",
  onInputValueChange,
  onSelect,
  loading,
  ...props
}: RootProps) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const [behavior] = useState(createCommandBehavior);
  const [highlighted, setHighlighted] = useValue("");
  const [isEmpty, setEmpty] = useValue(false);
  const [inputValue, setInputValue] = useControllable(inputValueProp, defaultInputValue, (next) =>
    onInputValueChange?.({ inputValue: next }),
  );
  useWatch(highlighted, () =>
    behavior.update({ highlighted: highlighted(), setHighlighted, setEmpty }),
  );
  // 文字を変えたら、いちばん上の項目を Enter で選択できるようにする
  useWatch(inputValue, () => behavior.restart());
  const isLoading = () => read(loading) ?? false;
  return (
    <CommandContext.Provider
      value={{
        id,
        behavior,
        inputValue,
        setInputValue,
        highlighted,
        isEmpty,
        isLoading,
        onSelect,
      }}
    >
      <div {...props} id={id} data-scope="command" data-part="root" />
    </CommandContext.Provider>
  );
}

type InputProps = Omit<ComponentProps<"input">, "value" | "defaultValue" | "type" | "size">;

/** 検索の入力欄。名前は aria-label で付ける。省略すると placeholder が名前になる */
function Input({ onChange, onCompositionEnd, onKeyDown, ...props }: InputProps) {
  const command = useCommand();
  const { behavior, highlighted, isLoading } = command;
  const text = useTextValue({
    value: useAttribute(command.inputValue),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      onChange?.(event);
      command.setInputValue((event.currentTarget as HTMLInputElement).value);
    },
    onCompositionEnd,
  });
  const current = () => highlighted() || undefined;
  return (
    <div data-scope="command" data-part="control">
      <Dynamic>{() => isLoading() && <Spinner size="sm" aria-hidden="true" />}</Dynamic>
      <input
        autocomplete="off"
        autocapitalize="none"
        autocorrect="off"
        {...({ spellcheck: "false" } as object)}
        {...props}
        {...text}
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-autocomplete="list"
        aria-controls={`${command.id}-list`}
        aria-activedescendant={computed(() => current())}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          onKeyDown?.(event);
          behavior.onKeyDown(event);
        }}
        data-scope="command"
        data-part="input"
      />
    </div>
  );
}

/** 候補の一覧。高さが決まっていて、中でスクロールする。Empty と Loading は、この後ろに置く */
function List({ ref, ...props }: ComponentProps<"div">) {
  const { id, behavior, isLoading, isEmpty } = useCommand();
  const listRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (listRef.current) return behavior.attach(listRef.current);
  }, [behavior]);
  return (
    <div
      aria-label="候補"
      {...props}
      ref={(node: HTMLElementTagNameMap["div"] | null) => {
        listRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      id={`${id}-list`}
      role="listbox"
      tabindex={-1}
      aria-busy={computed(() => isLoading() ? "true" : undefined)}
      hidden={computed(() => isEmpty())}
      // 項目を押しても、フォーカスを入力欄に残す
      onMouseDown={(event) => event.preventDefault()}
      data-scope="command"
      data-part="list"
    />
  );
}

type ItemProps = Omit<ComponentProps<"div">, "id" | "onSelect"> & {
  value: string;
  disabled?: MaybeSignal<boolean | undefined>;
  /** この項目を選択したときに呼ぶ。Root の onSelect より先に呼ぶ */
  onSelect?: () => void;
  /** リンクにする場合に、`<a>` を子に渡す */
  asChild?: boolean;
};

function Item({ value, disabled, onSelect, asChild = false, onClick, ...props }: ItemProps) {
  const command = useCommand();
  const id = useId();
  const isHighlighted = useComputed(() => command.highlighted() === id);
  const isDisabled = () => read(disabled) ?? false;
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      {...props}
      id={id}
      role="option"
      tabindex={-1}
      aria-selected={computed(() => isHighlighted() ? "true" : "false")}
      aria-disabled={computed(() => isDisabled() ? "true" : undefined)}
      data-highlighted={computed(() => isHighlighted() ? "" : undefined)}
      data-disabled={computed(() => isDisabled() ? "" : undefined)}
      onPointerMove={(event: PointerEvent<HTMLDivElement>) => {
        props.onPointerMove?.(event);
        command.behavior.onPointerMove(event, (event.currentTarget as HTMLDivElement));
      }}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        if (isDisabled()) return event.preventDefault();
        onClick?.(event);
        onSelect?.();
        command.onSelect?.({ value });
      }}
      data-scope="command"
      data-part="item"
    />
  );
}

/** 項目の名前。アイコンや Kbd と並べるときに使う */
function ItemText(props: ComponentProps<"div">) {
  return <div {...props} data-scope="command" data-part="item-text" />;
}

const GroupContext = createContext("");

function ItemGroup(props: ComponentProps<"div">) {
  const labelId = useId();
  return (
    <GroupContext.Provider value={labelId}>
      <div
        role="group"
        aria-labelledby={labelId}
        {...props}
        data-scope="command"
        data-part="item-group"
      />
    </GroupContext.Provider>
  );
}

function ItemGroupLabel(props: ComponentProps<"div">) {
  const id = useContext(GroupContext);
  return <div {...props} id={id} data-scope="command" data-part="item-group-label" />;
}

/** 読み上げソフトに変化が伝わるように、要素は残し、中の文だけを入れ替える */
function Message({ shown, children }: { shown: () => boolean; children: ReactNode }) {
  return (
    <div role="status" data-scope="command" data-part="message">
      <Dynamic>{() => shown() && children}</Dynamic>
    </div>
  );
}

/** 項目が 1 つもないときだけ表示する */
function Empty({ children = "該当する候補がありません" }: { children?: ReactNode }) {
  const { isEmpty, isLoading } = useCommand();
  return <Message shown={() => isEmpty() && !isLoading()}>{children}</Message>;
}

/** 読み込み中で、項目がまだないときだけ表示する */
function Loading({ children = "読み込み中" }: { children?: ReactNode }) {
  const { isEmpty, isLoading } = useCommand();
  return <Message shown={() => isEmpty() && isLoading()}>{children}</Message>;
}

export const Command = {
  Root,
  Input,
  List,
  Item,
  ItemText,
  ItemGroup,
  ItemGroupLabel,
  Empty,
  Loading,
};
