/** @jsxImportSource hono/jsx */
// packages/react/src/components/tabs/tabs.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { createContext, useContext, useId, useLayoutEffect, useRef } from "hono/jsx";
import type { ComponentProps, KeyboardEvent, MouseEvent, ReactNode } from "../../../jsx";
import {
  type emphases,
  onTabsKeyDown,
  watchTabStop,
  type TabsConfig,
} from "@design-css/core/internal";
import { useControllable, type MaybeSignal } from "../../../lib/state";

// 素の button と role で作る。見た目は tabs.css、キーボード操作は tabs-behavior.ts。
// ここは、選択中の値を持つことと、HTML を出すことだけをする
/** 指定しなければ、デザインの --ui-tabs-emphasis の種類になる */
export type TabsEmphasis = (typeof emphases.tabs)[number];

type TabsContextValue = TabsConfig & {
  id: string;
  /** 選択中の値を読む */
  current: () => string | undefined;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs() {
  const context = useContext(TabsContext);
  if (!context) throw new Error("Tabs の部品は Tabs.Root の中に置く");
  return context;
}

// aria-controls などは空白で区切って複数の id を書くので、id に空白を入れない
const idPart = (value: string) => value.replace(/\s/g, (space) => `_${space.charCodeAt(0)}_`);
const triggerId = (id: string, value: string) => `${id}-trigger-${idPart(value)}`;
const contentId = (id: string, value: string) => `${id}-content-${idPart(value)}`;

type RootProps = Omit<ComponentProps<"div">, "defaultValue"> &
  Partial<Pick<TabsConfig, "orientation" | "activationMode">> & {
    value?: MaybeSignal<string | undefined>;
    defaultValue?: string;
    onValueChange?: (details: { value: string }) => void;
    emphasis?: TabsEmphasis;
  };

function Root({
  value,
  defaultValue,
  onValueChange,
  orientation = "horizontal",
  activationMode = "automatic",
  emphasis,
  ...props
}: RootProps) {
  const generatedId = useId();
  const [current, setValue] = useControllable<string | undefined>(
    value,
    defaultValue,
    (next) => next !== undefined && onValueChange?.({ value: next }),
  );
  return (
    <TabsContext.Provider
      value={{
        id: props.id ?? generatedId,
        current,
        setValue,
        orientation,
        activationMode,
      }}
    >
      <div data-emphasis={emphasis} {...props} data-scope="tabs" data-part="root" />
    </TabsContext.Provider>
  );
}

function List({ ref, onKeyDown, ...props }: ComponentProps<"div">) {
  const tabs = useTabs();
  const listRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (listRef.current) return watchTabStop(listRef.current);
  }, []);
  return (
    // oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- フォーカスは中のタブが受け取る
    <div
      role="tablist"
      aria-orientation={tabs.orientation}
      {...props}
      ref={(node: HTMLElementTagNameMap["div"] | null) => {
        listRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        onTabsKeyDown(event, (event.currentTarget as HTMLDivElement), tabs);
      }}
      data-scope="tabs"
      data-part="list"
    />
  );
}

/** 選択中のタブに重なる面（plain では下線）。List の直下に置く */
function Indicator(props: ComponentProps<"div">) {
  return <div {...props} data-scope="tabs" data-part="indicator" />;
}

type TriggerProps = ComponentProps<"button"> & { value: string };

function Trigger({ value, onClick, ...props }: TriggerProps) {
  const { id, current, setValue } = useTabs();
  const isSelected = () => current() === value;
  return (
    <button
      type="button"
      id={triggerId(id, value)}
      {...props}
      role="tab"
      aria-selected={computed(() => isSelected() ? "true" : "false")}
      // 選択中でない content は隠れていて、読み上げソフトが移れない
      aria-controls={computed(() => isSelected() ? contentId(id, value) : undefined)}
      // Tab で止まるのは選択中のタブだけ。ほかへは矢印キーで移る。選択中のタブに止まれないときは watchTabStop が決める
      tabindex={computed(() => isSelected() || current() === undefined ? 0 : -1)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // Safari はクリックしたボタンにフォーカスを置かないので、続けて矢印キーで移れない
        (event.currentTarget as HTMLButtonElement).focus();
        setValue(value);
      }}
      data-value={value}
      data-scope="tabs"
      data-part="trigger"
    />
  );
}

type ContentProps = ComponentProps<"div"> & { value: string };

function Content({ value, ...props }: ContentProps) {
  const { id, current } = useTabs();
  return (
    <div
      tabindex={0}
      aria-labelledby={triggerId(id, value)}
      {...props}
      id={contentId(id, value)}
      role="tabpanel"
      hidden={computed(() => current() !== value)}
      data-scope="tabs"
      data-part="content"
    />
  );
}

/** 選択中の値を読む */
function Context({
  children,
}: {
  children: (context: {
    value: string | undefined;
    setValue: (value: string) => void;
  }) => ReactNode;
}) {
  const { current, setValue } = useTabs();
  return children({ value: current(), setValue });
}

export const Tabs = { Root, List, Indicator, Trigger, Content, Context };
