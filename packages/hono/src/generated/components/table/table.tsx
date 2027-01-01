/** @jsxImportSource hono/jsx */
// packages/react/src/components/table/table.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { useMemo, useRef } from "hono/jsx";
import { useEffect } from "../../../lib/effects";
import type { ComponentProps } from "../../../jsx";
import { pressOnce, type emphases } from "@design-css/core/internal";
import { read, useValue, type MaybeSignal } from "../../../lib/state";

// 見た目は table.css。並べ替えやページ送りの計算は持たず、使う側が渡した値を表示する
/** 指定しなければ、デザインの --ui-table-emphasis の種類になる */
export type TableEmphasis = (typeof emphases.table)[number];

/** sm は、行と見出しの高さを詰める */
export type TableSize = "sm" | "md";

// 真偽の属性は、真なら空文字で付け、偽なら付けない
const flag = (value: boolean | undefined) => (value ? "" : undefined);

type RootProps = ComponentProps<"table"> & {
  emphasis?: TableEmphasis;
  /** 標準は md */
  size?: TableSize;
  /** 指定すると、この高さを超えた分を表の中でスクロールし、見出しの行を固定する */
  maxHeight?: string;
  /**
   * 横にスクロールしても動かさない列の数。左端から数える。
   * 固定した列が見えている幅の半分を超える場合は、固定しない
   */
  pinnedColumns?: 1 | 2 | 3;
};

/** フォーカスした部品と、固定した列の間に空ける幅。フォーカスの輪が隠れないようにする */
const FOCUS_GAP = 8;

/**
 * フォーカスした部品が固定した列の下に隠れていたら、見える位置までスクロールする。
 * scroll-padding では、一部が隠れた部品は動かず、固定した列の中の部品では表が左端まで戻る
 */
function revealFocused(root: HTMLElement, target: Element) {
  const cell = target.closest<HTMLTableCellElement>("th, td");
  const row = cell?.closest("tr");
  // マウスで押した部品は、押している間に動くと操作が途切れるので、そのままにする
  if (!cell || !row || !target.matches(":focus-visible")) return;
  const pinned = [...row.cells].filter((item) => getComputedStyle(item).position === "sticky");
  const last = pinned.at(-1);
  if (!last || pinned.includes(cell)) return;
  const hidden =
    last.getBoundingClientRect().right + FOCUS_GAP - target.getBoundingClientRect().left;
  if (hidden > 0) root.scrollLeft -= hidden;
}

/** はみ出したときにスクロールする div で <table> を囲む。props は <table> に渡す。名前は aria-label で付ける */
function Root({ emphasis, size, maxHeight, pinnedColumns, ...props }: RootProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useValue(false);
  const [scrolled, setScrolled] = useValue(false);
  const [pinnable, setPinnable] = useValue(true);
  useEffect(() => {
    // jsdom にはない。幅を測れなくても、表は表示できる
    if (typeof ResizeObserver === "undefined") return;
    const root = ref.current!;
    const table = root.querySelector("table")!;
    let frame = 0;
    let observed: Element[] = [];
    /** 列の幅は中身で決まるので、見出しの幅を測って、2 列目からの位置を CSS に渡す */
    const measureColumns = () => {
      const cells = [...(table.rows[0]?.cells ?? [])].slice(0, pinnedColumns ?? 0);
      let offset = 0;
      cells.forEach((cell, index) => {
        // 端数を切り捨てて重ね、列の間に隙間ができないようにする
        root.style.setProperty(`--ui-table-pin-${index + 1}`, `${Math.floor(offset)}px`);
        offset += cell.getBoundingClientRect().width;
      });
      setPinnable(offset <= root.clientWidth / 2);
      // 表の幅が変わらなくても、列の幅は変わることがある
      for (const cell of observed)
        if (!cells.includes(cell as HTMLTableCellElement)) observer.unobserve(cell);
      for (const cell of cells) if (!observed.includes(cell)) observer.observe(cell);
      observed = cells;
    };
    const measure = () => {
      setScrollable(root.scrollWidth > root.clientWidth || root.scrollHeight > root.clientHeight);
      root.style.setProperty("--ui-table-viewport-width", `${root.clientWidth}px`);
      if (pinnedColumns) measureColumns();
    };
    // ここで大きさを変えると、ブラウザが ResizeObserver loop のエラーを出すので、次の描画まで待つ
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(root);
    observer.observe(table);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
    // maxHeight が変わると、Hono では測った値も消えるので、測り直す
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- useValue の set は useState のもので、変わらない
  }, [pinnedColumns, maxHeight]);
  // Hono は、style が別のオブジェクトになるたびに、上で書いた --ui-table-* も消す。描き直しても同じものを渡す
  const style = useMemo(() => (maxHeight === undefined ? undefined : { maxHeight }), [maxHeight]);
  return (
    <div
      ref={ref}
      // はみ出しているときだけフォーカスできるようにして、キーボードでもスクロールできるようにする
      tabindex={computed(() => scrollable() ? 0 : undefined)}
      role={computed(() => scrollable() ? "group" : undefined)}
      aria-label={computed(() => scrollable() ? props["aria-label"] : undefined)}
      aria-labelledby={computed(() => scrollable() ? props["aria-labelledby"] : undefined)}
      data-emphasis={emphasis}
      data-size={size}
      data-sticky-header={flag(maxHeight !== undefined)}
      data-pinned={computed(() => pinnable() ? pinnedColumns : undefined)}
      data-scrolled={computed(() => flag(scrolled()))}
      onScroll={(event) => {
        // 中のスクロールする要素からも届く
        if (event.target === (event.currentTarget as HTMLElementTagNameMap["div"])) setScrolled((event.currentTarget as HTMLElementTagNameMap["div"]).scrollLeft !== 0);
      }}
      onFocusIn={(event) => {
        const root = (event.currentTarget as HTMLElementTagNameMap["div"]);
        const target = event.target as Element;
        // ブラウザがスクロールしたあとの位置で調べる
        if (pinnedColumns && target !== root)
          requestAnimationFrame(() => revealFocused(root, target));
      }}
      style={style}
      data-scope="table"
      data-part="root"
    >
      <table {...props} data-scope="table" data-part="table" />
    </div>
  );
}

function Header(props: ComponentProps<"thead">) {
  return <thead {...props} data-scope="table" data-part="header" />;
}

function Body(props: ComponentProps<"tbody">) {
  return <tbody {...props} data-scope="table" data-part="body" />;
}

/** 合計の行など */
function Footer(props: ComponentProps<"tfoot">) {
  return <tfoot {...props} data-scope="table" data-part="footer" />;
}

type RowProps = ComponentProps<"tr"> & {
  /** 選択中の行。見た目だけを変える。選択中であることは、行の中の Checkbox などで伝える */
  selected?: MaybeSignal<boolean | undefined>;
};

function Row({ selected, ...props }: RowProps) {
  return <tr data-selected={computed(() => flag(read(selected)))} {...props} data-scope="table" data-part="row" />;
}

type CellLook = {
  /** 金額や件数。右に寄せ、数字の幅をそろえる */
  numeric?: boolean;
  /** 横の位置。標準は start。数字は numeric を使う */
  align?: "start" | "center" | "end";
  /** 列を中身の幅まで縮め、折り返さない（番号・日付・ステータス・操作） */
  fit?: boolean;
};
const look = ({ numeric, align, fit }: CellLook) => ({
  "data-numeric": flag(numeric),
  "data-align": align,
  "data-fit": flag(fit),
});

// HTML の古い align 属性と名前が重なるので、外しておく
type HeadProps = Omit<ComponentProps<"th">, "align"> & CellLook;
type CellProps = Omit<ComponentProps<"td">, "align"> & CellLook;

/** 列の見出し */
function Head({ numeric, align, fit, ...props }: HeadProps) {
  return (
    <th
      scope="col"
      {...look({ numeric, align, fit })}
      {...props}
      data-scope="table"
      data-part="head"
    />
  );
}

export type SortDirection = "asc" | "desc";

type SortableHeadProps = HeadProps & {
  /** この列で並べ替えているときの向き。ほかの列で並べ替えているときは指定しない */
  direction?: MaybeSignal<SortDirection | undefined>;
  /** 見出しを押したとき。次の向きは使う側が決める */
  onSort?: () => void;
};

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

/** 並べ替えできる列の見出し。向きは aria-sort で伝え、CSS がそれを見て矢印を描く */
function SortableHead({
  direction,
  onSort,
  numeric,
  align,
  fit,
  children,
  ...props
}: SortableHeadProps) {
  const sort = () => {
    const current = read(direction);
    return current && ARIA_SORT[current];
  };
  return (
    <th
      scope="col"
      aria-sort={computed(() => sort())}
      {...look({ numeric, align, fit })}
      {...props}
      data-scope="table"
      data-part="head"
    >
      <button
        type="button"
        onClick={onSort}
        onKeyDown={pressOnce()}
        data-scope="table"
        data-part="sort-trigger"
      >
        {children}
      </button>
    </th>
  );
}

function Cell({ numeric, align, fit, ...props }: CellProps) {
  return <td {...look({ numeric, align, fit })} {...props} data-scope="table" data-part="cell" />;
}

/** 行の見出しにするセル（請求書番号や部署名など）。見た目は Cell と同じ */
function RowHeader({ numeric, align, fit, ...props }: HeadProps) {
  return (
    <th
      scope="row"
      {...look({ numeric, align, fit })}
      {...props}
      data-scope="table"
      data-part="cell"
    />
  );
}

type EmptyProps = ComponentProps<"td"> & {
  /** 列の数 */
  colspan: number;
};

/** 該当するデータがないときに、Body の中に置く行。横にスクロールする表でも、見えている範囲の中央に表示する */
function Empty({ children, ...props }: EmptyProps) {
  return (
    <tr data-scope="table" data-part="empty">
      <td {...props} data-scope="table" data-part="cell">
        <div data-scope="table" data-part="empty-text">
          {children}
        </div>
      </td>
    </tr>
  );
}

export const Table = {
  Root,
  Header,
  Body,
  Footer,
  Row,
  Head,
  SortableHead,
  Cell,
  RowHeader,
  Empty,
};
