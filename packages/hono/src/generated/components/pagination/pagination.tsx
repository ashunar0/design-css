/** @jsxImportSource hono/jsx */
// packages/react/src/components/pagination/pagination.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { createContext, useContext } from "hono/jsx";
import type { ComponentProps, MouseEvent, ReactNode } from "../../../jsx";
import { pressOnce, getPages, type PaginationPage } from "@design-css/core/internal";
import { Slot } from "../../lib/slot";
import { read, useComputed, useValue, type MaybeSignal } from "../../../lib/state";

export type { PaginationPage };

// 見た目は pagination.css。getPageUrl を渡すとリンク、渡さなければボタンになる
type PaginationContextValue = {
  /** 現在のページ（1 から） */
  page: number;
  pageSize: number;
  /** 全件数 */
  count: number;
  totalPages: number;
  /** 番号と省略の並び */
  pages: PaginationPage[];
  /** 現在のページに表示する範囲。rows.slice(start, end) で使う */
  pageRange: { start: number; end: number };
  setPage: (page: number) => void;
};
type PageUrl = (details: { page: number; pageSize: number }) => string;

const PaginationContext = createContext<{
  page: () => number;
  pageSize: () => number;
  count: () => number;
  totalPages: () => number;
  pages: () => PaginationPage[];
  setPage: (page: number) => void;
  getPageUrl?: PageUrl;
} | null>(null);

function usePagination() {
  const context = useContext(PaginationContext);
  if (!context) throw new Error("Pagination の部品は Pagination.Root の中に置く");
  return context;
}

type RootProps = Omit<ComponentProps<"nav">, "onChange"> & {
  /** 全件数 */
  count: MaybeSignal<number>;
  pageSize?: MaybeSignal<number>;
  /** 現在のページの左右に表示する番号の数 */
  siblingCount?: number;
  /** 両端に表示する番号の数 */
  boundaryCount?: number;
  page?: MaybeSignal<number | undefined>;
  defaultPage?: number;
  onPageChange?: (details: { page: number; pageSize: number }) => void;
  /** 渡すと、番号と矢印がリンクになる。現在のページは URL から読んで page に渡す */
  getPageUrl?: PageUrl;
};

/** 中身を省略すると、前へ・番号・次へを並べる */
function Root({
  count: countProp,
  pageSize: pageSizeProp = 10,
  siblingCount = 1,
  boundaryCount = 1,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  getPageUrl,
  children,
  ...props
}: RootProps) {
  const [ownPage, setOwnPage] = useValue(defaultPage);
  const count = () => read(countProp);
  const pageSize = () => read(pageSizeProp);
  const totalPages = useComputed(() => Math.max(Math.ceil(count() / pageSize()), 1));
  // 絞り込みで件数が減り、現在のページがなくなったときは、最後のページにする
  const clamp = (value: number) => Math.max(1, Math.min(value, totalPages()));
  const page = useComputed(() => clamp(read(pageProp) ?? ownPage()));
  // 並びが同じなら、番号を描き直さないように、文字にして比べる
  const pagesText = useComputed(() =>
    JSON.stringify(getPages(page(), totalPages(), siblingCount, boundaryCount)),
  );
  const pages = useComputed<PaginationPage[]>(() => JSON.parse(pagesText()));
  const setPage = (value: number) => {
    const next = clamp(value);
    if (next === page()) return;
    setOwnPage(next);
    onPageChange?.({ page: next, pageSize: pageSize() });
  };
  return (
    <PaginationContext.Provider
      value={{
        page,
        pageSize,
        count,
        totalPages,
        pages,
        setPage,
        getPageUrl,
      }}
    >
      <nav aria-label="ページ送り" {...props} data-scope="pagination" data-part="root">
        {children ?? (
          <>
            <PrevTrigger />
            <Items />
            <NextTrigger />
          </>
        )}
      </nav>
    </PaginationContext.Provider>
  );
}

type TriggerProps = ComponentProps<"button"> & {
  /** ルーターの Link などを渡す */
  asChild?: boolean;
};

// 番号と矢印の共通部分
function Target({
  part,
  target,
  asChild = false,
  disabled: disabledProp,
  onClick,
  onKeyDown,
  ...props
}: TriggerProps & {
  part: string;
  /** 移動先のページ。端で、移動先がなければ null */
  target: () => number | null;
}) {
  const { pageSize, setPage, getPageUrl } = usePagination();
  const disabled = () => read(disabledProp) || target() === null;
  const attrs = { "data-scope": "pagination", "data-part": part };

  if (getPageUrl && !asChild)
    return (
      // oxlint-disable-next-line jsx-a11y/anchor-has-content -- 中身と aria-label は props で渡す
      <a
        // 押せないリンクは href を付けない。href がなくなっても、押したリンクからフォーカスが外れないようにする
        role={computed(() => disabled() ? "link" : undefined)}
        aria-disabled={computed(() => disabled() ? "true" : undefined)}
        tabindex={computed(() => disabled() && !read(disabledProp) ? 0 : undefined)}
        href={computed(() => disabled() ? undefined : getPageUrl({ page: target()!, pageSize: pageSize() }))}
        {...(props as ComponentProps<"a">)}
        onClick={onClick as unknown as ComponentProps<"a">["onClick"]}
        onKeyDown={pressOnce(onKeyDown as unknown as ComponentProps<"a">["onKeyDown"])}
        {...attrs}
      />
    );

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const next = target();
    if (disabled() || next === null) return event.preventDefault();
    onClick?.(event);
    if (!event.defaultPrevented) setPage(next);
  };
  if (asChild)
    return (
      <Slot
        aria-disabled={computed(() => disabled() ? "true" : undefined)}
        tabindex={computed(() => disabled() ? -1 : undefined)}
        {...props}
        onClick={handleClick}
        onKeyDown={pressOnce(onKeyDown)}
        {...attrs}
      />
    );
  return (
    <button
      // 端で disabled にすると、押したボタンからフォーカスが外れる
      aria-disabled={computed(() => target() === null ? "true" : undefined)}
      {...props}
      type="button"
      disabled={disabledProp}
      onClick={handleClick}
      onKeyDown={pressOnce(onKeyDown)}
      {...attrs}
    />
  );
}

type ItemProps = Omit<TriggerProps, "value"> & { value: number };

function Item({ value, children, ...props }: ItemProps) {
  const { page } = usePagination();
  const target = () => value;
  return (
    <Target
      aria-label={`${value} ページ目`}
      aria-current={computed(() => value === page() ? "page" : undefined)}
      {...props}
      part="item"
      target={target}
    >
      {/* 中身を省略したら番号を表示する。asChild の中身は、渡された要素が持つ */}
      {children === undefined && !props.asChild ? value : children}
    </Target>
  );
}

/** 番号と省略の並び */
function Items() {
  const { pages } = usePagination();
  return (
    <>
      <Dynamic>{() => pages().map((item) =>
        item.type === "page" ? (
          <Item key={item.value} value={item.value} />
        ) : (
          <Ellipsis key={item.side} />
        ),
      )}</Dynamic>
    </>
  );
}

// 矢印の 4 つは、中身がなければ CSS が矢印を描く
function FirstTrigger(props: TriggerProps) {
  const { page } = usePagination();
  const target = () => (page() > 1 ? 1 : null);
  return <Target aria-label="最初のページ" {...props} part="first-trigger" target={target} />;
}

function PrevTrigger(props: TriggerProps) {
  const { page } = usePagination();
  const target = () => (page() > 1 ? page() - 1 : null);
  return <Target aria-label="前のページ" {...props} part="prev-trigger" target={target} />;
}

function NextTrigger(props: TriggerProps) {
  const { page, totalPages } = usePagination();
  const target = () => (page() < totalPages() ? page() + 1 : null);
  return <Target aria-label="次のページ" {...props} part="next-trigger" target={target} />;
}

function LastTrigger(props: TriggerProps) {
  const { page, totalPages } = usePagination();
  const target = () => (page() < totalPages() ? totalPages() : null);
  return <Target aria-label="最後のページ" {...props} part="last-trigger" target={target} />;
}

function Ellipsis({ children = "…", ...props }: ComponentProps<"span">) {
  return (
    <span aria-hidden="true" {...props} data-scope="pagination" data-part="ellipsis">
      {children}
    </span>
  );
}

/** 番号の並びや現在の範囲を読む */
function Context({ children }: { children: (context: PaginationContextValue) => ReactNode }) {
  const { page, pageSize, count, totalPages, pages, setPage } = usePagination();
  const start = (page() - 1) * pageSize();
  return children({
    page: page(),
    pageSize: pageSize(),
    count: count(),
    totalPages: totalPages(),
    pages: pages(),
    pageRange: { start, end: Math.min(start + pageSize(), count()) },
    setPage,
  });
}

export const Pagination = {
  Root,
  Items,
  Item,
  FirstTrigger,
  PrevTrigger,
  NextTrigger,
  LastTrigger,
  Ellipsis,
  Context,
};
