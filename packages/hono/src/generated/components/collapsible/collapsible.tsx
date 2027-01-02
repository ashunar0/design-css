/** @jsxImportSource hono/jsx */
// packages/react/src/components/collapsible/collapsible.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { createContext, useContext } from "hono/jsx";
import type { ComponentProps } from "../../../jsx";
import { read, useControllable, useValue, type MaybeSignal } from "../../../lib/state";
import {
  DisclosureRoot,
  DisclosureTrigger,
  type Disclosure,
  type DisclosureRootProps,
  type DisclosureTriggerProps,
} from "../disclosure/disclosure";

// 1 か所だけを開閉する。素の <details> で作る。見た目は collapsible.css と disclosure.css、動きは disclosure.tsx
const CollapsibleContext = createContext<Disclosure | null>(null);

function useCollapsible() {
  const context = useContext(CollapsibleContext);
  if (!context) throw new Error("Collapsible の部品は Collapsible.Root の中に置く");
  return context;
}

type RootProps = Omit<DisclosureRootProps, "name"> & {
  open?: MaybeSignal<boolean | undefined>;
  defaultOpen?: boolean;
  onOpenChange?: (details: { open: boolean }) => void;
  /** 開閉できないようにする */
  disabled?: MaybeSignal<boolean | undefined>;
};

function Root({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled: disabledProp,
  ...props
}: RootProps) {
  const [open, setOpen] = useControllable(openProp, defaultOpen, (next) =>
    onOpenChange?.({ open: next }),
  );
  const [request, setRequest] = useValue<object>({});
  const disabled = () => read(disabledProp) ?? false;
  const collapsible: Disclosure = {
    open,
    setOpen: (next) => {
      if (!disabled()) setOpen(next);
    },
    disabled,
    request,
    reset: () => setRequest({}),
  };
  return (
    <CollapsibleContext.Provider value={collapsible}>
      <DisclosureRoot
        disclosure={collapsible}
        {...props}
        data-scope="collapsible"
        data-part="root"
      />
    </CollapsibleContext.Provider>
  );
}

/** 開閉する行。矢印は CSS が文字の後ろに描く */
function Trigger(props: DisclosureTriggerProps) {
  const collapsible = useCollapsible();
  return (
    <DisclosureTrigger
      disclosure={collapsible}
      {...props}
      data-scope="collapsible"
      data-part="trigger"
    />
  );
}

function Content(props: ComponentProps<"div">) {
  return <div {...props} data-scope="collapsible" data-part="content" />;
}

export const Collapsible = { Root, Trigger, Content };
