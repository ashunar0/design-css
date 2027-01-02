/** @jsxImportSource hono/jsx */
// packages/react/src/components/accordion/accordion.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { createContext, useContext, useId, useRef } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { read, useControllable, useValue, useWatchAll, type MaybeSignal } from "../../../lib/state";
import {
  DisclosureRoot,
  DisclosureTrigger,
  type Disclosure,
  type DisclosureRootProps,
  type DisclosureTriggerProps,
} from "../disclosure/disclosure";

// 開閉する項目を並べる。項目ごとに素の <details> で作る。見た目は accordion.css と disclosure.css、動きは disclosure.tsx
type AccordionContextValue = {
  isOpen: (value: string) => boolean;
  setItem: (value: string, open: boolean) => void;
  disabled: () => boolean;
  request: () => object;
  reset: () => void;
  /** 同じ name の <details> は、ブラウザが 1 つだけを開いた状態にする。JavaScript が動かないページでも同じ */
  name: string | undefined;
};

const AccordionContext = createContext<AccordionContextValue | null>(null);

function useAccordion() {
  const context = useContext(AccordionContext);
  if (!context) throw new Error("Accordion の部品は Accordion.Root の中に置く");
  return context;
}

type RootProps = Omit<ComponentProps<"div">, "defaultValue"> & {
  /** 開いている項目の value */
  value?: MaybeSignal<string[] | undefined>;
  defaultValue?: string[];
  onValueChange?: (details: { value: string[] }) => void;
  /** 複数の項目を同時に開けるようにする。標準では、ほかの項目を開くと閉じる */
  multiple?: boolean;
  /** すべての項目を開閉できないようにする */
  disabled?: MaybeSignal<boolean | undefined>;
};

function Root({
  value: valueProp,
  defaultValue = [],
  onValueChange,
  multiple = false,
  disabled,
  ...props
}: RootProps) {
  const name = useId();
  const [value, setValue] = useControllable(valueProp, defaultValue, (next) =>
    onValueChange?.({ value: next }),
  );
  const [request, setRequest] = useValue<object>({});
  // 1 つだけ開くときに 2 つ以上渡されても、先頭だけを開く。2 つ開こうとすると、ブラウザが片方を閉じ続ける
  const opened = () => (multiple ? value() : value().slice(0, 1));
  // 続けて 2 つ開閉したとき（サーバーの HTML から動き始めたときなど）に、先の変更をなくさない
  const latest = useRef<readonly string[] | null>(null);
  useWatchAll(
    () => [value(), request()],
    () => {
      latest.current = opened();
    },
  );
  const accordion: AccordionContextValue = {
    isOpen: (item) => opened().includes(item),
    setItem: (item, open) => {
      const before = latest.current ?? opened();
      if (open === before.includes(item)) return;
      const next = open
        ? [...(multiple ? before : []), item]
        : before.filter((other) => other !== item);
      latest.current = next;
      setValue(next);
    },
    disabled: () => read(disabled) ?? false,
    request,
    reset: () => setRequest({}),
    name: multiple ? undefined : name,
  };
  return (
    <AccordionContext.Provider value={accordion}>
      <div {...props} data-scope="accordion" data-part="root" />
    </AccordionContext.Provider>
  );
}

const ItemContext = createContext<Disclosure | null>(null);

function useItem() {
  const context = useContext(ItemContext);
  if (!context) throw new Error("Accordion.ItemTrigger は Accordion.Item の中に置く");
  return context;
}

type ItemProps = Omit<DisclosureRootProps, "name"> & {
  value: string;
  disabled?: MaybeSignal<boolean | undefined>;
};

function Item({ value, disabled: disabledProp, ...props }: ItemProps) {
  const accordion = useAccordion();
  const disabled = () => read(disabledProp) || accordion.disabled();
  const item: Disclosure = {
    open: () => accordion.isOpen(value),
    setOpen: (open) => {
      if (!disabled()) accordion.setItem(value, open);
    },
    disabled,
    request: accordion.request,
    reset: accordion.reset,
    exclusive: accordion.name !== undefined,
  };
  return (
    <ItemContext.Provider value={item}>
      <DisclosureRoot
        disclosure={item}
        {...props}
        name={accordion.name}
        data-scope="accordion"
        data-part="item"
      />
    </ItemContext.Provider>
  );
}

/** 項目の見出し。矢印は CSS が右端に描く。見出しのレベルが必要なら、中に h3 などを置く */
function ItemTrigger(props: DisclosureTriggerProps) {
  const item = useItem();
  return (
    <DisclosureTrigger
      disclosure={item}
      {...props}
      data-scope="accordion"
      data-part="item-trigger"
    />
  );
}

function ItemContent(props: ComponentProps<"div">) {
  return <div {...props} data-scope="accordion" data-part="item-content" />;
}

export const Accordion = { Root, Item, ItemTrigger, ItemContent };
