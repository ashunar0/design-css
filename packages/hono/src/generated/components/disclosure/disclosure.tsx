/** @jsxImportSource hono/jsx */
// packages/react/src/components/disclosure/disclosure.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { useRef } from "hono/jsx";
import type { ComponentProps, MouseEvent, ToggleEvent } from "../../../jsx";
import { isNestedControl, pressOnce } from "@design-css/core/internal";
import { useWatchAll } from "../../../lib/state";

// Collapsible と Accordion に共通の、素の <details> の土台。見た目は disclosure.css。
// 開いているかの値は持たず、<details> を値に合わせる。data-scope と data-part は、それぞれの部品が渡す

export type Disclosure = {
  /** 開いているかを読む */
  open: () => boolean;
  /** 開閉を頼む。使う側が断ったときは、open が変わらない */
  setOpen: (open: boolean) => void;
  disabled: () => boolean;
  /** reset を呼ぶたびに変わる */
  request: () => object;
  /** open が変わらなくても、<details> を open の値に合わせ直す */
  reset: () => void;
  /** 1 つだけ開く項目。ブラウザが閉じるのは、同じ name の項目を開いたときだけ */
  exclusive?: boolean;
};

type WithDisclosure = { disclosure: Disclosure };

export type DisclosureRootProps = Omit<ComponentProps<"details">, "open" | "name"> & {
  /** 同じ name の <details> は、1 つだけが開く。Hono の型にはまだない */
  name?: string | undefined;
};

export function DisclosureRoot({
  disclosure,
  ref,
  onToggle,
  ...props
}: DisclosureRootProps & WithDisclosure) {
  const { open, setOpen, request, reset, exclusive = false } = disclosure;
  const details = useRef<HTMLDetailsElement | null>(null);
  const isStarted = useRef(false);
  useWatchAll(
    () => [open(), request()],
    () => {
      const element = details.current;
      if (!element) return;
      if (element.open !== open()) {
        // React は、サーバーの HTML をそのまま使う。JavaScript が動く前に開閉されていたら、値のほうを合わせる。
        // Hono は要素を作り直すので、最初の状態に戻る
        if (!isStarted.current) {
          setOpen(element.open);
          reset();
        } else element.open = open();
      }
      isStarted.current = true;
    },
  );
  return (
    <details
      // サーバーの HTML を、JavaScript が動く前に開閉しても、React の警告を出さない
      
      {...props}
      ref={(node: HTMLElementTagNameMap["details"] | null) => {
        details.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      open={computed(() => open())}
      onToggle={(event: ToggleEvent<HTMLDetailsElement>) => {
        onToggle?.(event);
        // ブラウザが直接開閉したとき（ページ内検索、リンクでの移動、同じ name の項目の開閉）に、値を合わせる
        const element = details.current;
        if (!element || element.open === open()) return;
        // 開いた側の項目が値を変える。断られたら、ここでは開いたままに戻す
        if (element.open || !exclusive) setOpen(element.open);
        reset();
      }}
    />
  );
}

export type DisclosureTriggerProps = ComponentProps<"summary">;

/** <summary> に disabled はないので、フォーカスを受け取らないようにし、クリックは disclosure.css でも止める */
export function DisclosureTrigger({
  disclosure,
  onClick,
  onKeyDown,
  ...props
}: DisclosureTriggerProps & WithDisclosure) {
  const { open, setOpen, disabled } = disclosure;
  return (
    <summary
      aria-disabled={computed(() => disabled() ? "true" : undefined)}
      tabindex={computed(() => disabled() ? -1 : undefined)}
      {...props}
      onKeyDown={pressOnce(onKeyDown)}
      onClick={(event: MouseEvent<HTMLElement>) => {
        onClick?.(event);
        // 中に置いたリンクやボタンを押したときは、ブラウザと同じく開閉しない
        if (event.defaultPrevented || isNestedControl(event, (event.currentTarget as HTMLElement)))
          return;
        // ブラウザに開閉させると、制御している側が断っても、一瞬開く
        event.preventDefault();
        if (!disabled()) setOpen(!open());
      }}
    />
  );
}
