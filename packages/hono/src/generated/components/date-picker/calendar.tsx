/** @jsxImportSource hono/jsx */
// packages/react/src/components/date-picker/calendar.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { parse, type DateView } from "@zag-js/date-picker";
import { useComputed } from "../../../lib/state";
import { Part } from "../../../lib/zag";
import { VisuallyHidden } from "../visually-hidden";
import { useApi } from "./context";

const COLUMNS = 4;
const WEEK_DAYS = [..."日月火水木金土"];

/** 日・月・年の表。見出しを押すと、日 → 月 → 年の順に切り替わる */
export function Calendar() {
  const api = useApi();
  const current = useComputed(() => api().view);
  const view = current();
  return <View key={view} view={view} />;
}

function View({ view }: { view: DateView }) {
  const api = useApi();
  const title = useComputed(() => {
    const { start } = api().visibleRange;
    if (view === "day") return `${start.year}年${start.month}月`;
    if (view === "month") return `${start.year}年`;
    const decade = api().getDecade();
    return `${decade.start}年〜${decade.end}年`;
  });
  // 並べる値を 1 つの文字列にする。同じ月の中の操作では変わらないので、Hono 版で表を描き直さずに済む
  const layout = useComputed(() => {
    const options = { columns: COLUMNS };
    const rows =
      view === "day"
        ? api().weeks
        : (view === "month" ? api().getMonthsGrid(options) : api().getYearsGrid(options)).map(
            (row) => row.map(({ value }) => value),
          );
    return rows.map((row) => row.join(" ")).join("\n");
  });
  const rows = layout()
    .split("\n")
    .map((row) => row.split(" "));

  return (
    <div data-scope="date-picker" data-part="view">
      <Part as="div" zag={() => api().getViewControlProps({ view })}>
        <Part as="button" zag={() => api().getPrevTriggerProps({ view })} />
        <Part as="button" zag={() => api().getViewTriggerProps({ view })}>
          <Dynamic>{() => title()}</Dynamic>
        </Part>
        <Part as="button" zag={() => api().getNextTriggerProps({ view })} />
        {/* 前後の月に移動したときに読み上げる。ボタンの中の文字に付けると、伝わらないことがある */}
        <VisuallyHidden aria-live="polite"><Dynamic>{() => title()}</Dynamic></VisuallyHidden>
      </Part>
      <Part
        as="table"
        zag={() => api().getTableProps({
          view,
          columns: view === "day" ? undefined : COLUMNS,
        })}
        // 標準の名前は、期間の選択のときに「2026年12月 - 2026年12月」になる
        aria-label={computed(() => title())}
      >
        {view === "day" && (
          <Part as="thead" zag={() => api().getTableHeadProps({ view })}>
            <Part as="tr" zag={() => api().getTableRowProps({ view })}>
              {WEEK_DAYS.map((day) => (
                <Part key={day} as="th" zag={() => api().getTableHeaderProps({ view })}>
                  {day}
                </Part>
              ))}
            </Part>
          </Part>
        )}
        <Part as="tbody" zag={() => api().getTableBodyProps({ view })}>
          {rows.map((row, index) => (
            <Part key={index} as="tr" zag={() => api().getTableRowProps({ view })}>
              {row.map((value) => (
                <Cell key={value} view={view} value={value} />
              ))}
            </Part>
          ))}
        </Part>
      </Part>
    </div>
  );
}

/** 表の 1 マス。value は、日の表では "2026-12-28"、月と年の表では数 */
function Cell({ view, value }: { view: DateView; value: string }) {
  const api = useApi();
  if (view === "day") {
    const day = { value: parse(value) };
    return (
      <Part as="td" zag={() => api().getDayTableCellProps(day)}>
        <Part as="div" zag={() => api().getDayTableCellTriggerProps(day)}>
          {day.value.day}
        </Part>
      </Part>
    );
  }
  const cell = { value: Number(value) };
  return view === "month" ? (
    <Part as="td" zag={() => api().getMonthTableCellProps(cell)}>
      <Part as="div" zag={() => api().getMonthTableCellTriggerProps(cell)}>
        {value}月
      </Part>
    </Part>
  ) : (
    <Part as="td" zag={() => api().getYearTableCellProps(cell)}>
      <Part as="div" zag={() => api().getYearTableCellTriggerProps(cell)}>
        {value}年
      </Part>
    </Part>
  );
}
