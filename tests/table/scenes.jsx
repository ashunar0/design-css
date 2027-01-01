// Table の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Button } from "#ui/button";
import { Table } from "#ui/table";

const rows = [
  { id: "INV-3", due: "2027/01/31" },
  { id: "INV-1", due: "2026/12/28" },
  { id: "INV-2", due: "2026/12/20" },
];

/** 並べ替えと選択。最初は、期限の早い順 */
export function Sortable() {
  const [sort, setSort] = useState({ key: "due", direction: "asc" });
  const [selected, setSelected] = useState(["INV-1"]);
  const sorted = [...rows].sort(
    (a, b) => (a[sort.key] < b[sort.key] ? -1 : 1) * (sort.direction === "asc" ? 1 : -1),
  );
  const toggle = (id) =>
    setSelected((all) => (all.includes(id) ? all.filter((other) => other !== id) : [...all, id]));
  const head = (key) => ({
    direction: sort.key === key ? sort.direction : undefined,
    onSort: () =>
      setSort({ key, direction: sort.key === key && sort.direction === "asc" ? "desc" : "asc" }),
  });
  return (
    <Table.Root aria-label="請求書">
      <Table.Header>
        <Table.Row>
          <Table.Head>選択</Table.Head>
          <Table.SortableHead {...head("id")}>番号</Table.SortableHead>
          <Table.SortableHead {...head("due")}>期限</Table.SortableHead>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {sorted.map(({ id, due }) => (
          <Table.Row key={id} selected={selected.includes(id)}>
            <Table.Cell>
              <input
                type="checkbox"
                aria-label={`${id} を選択`}
                checked={selected.includes(id)}
                onChange={() => toggle(id)}
              />
            </Table.Cell>
            <Table.RowHeader>{id}</Table.RowHeader>
            <Table.Cell>{due}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}

/** 幅 28rem の枠からはみ出す表。左の 2 列を固定する。1 行目が選択中 */
export const Wide = (props) => (
  <div data-testid="frame" style={{ width: "28rem" }}>
    <Table.Root aria-label="請求書" pinnedColumns={2} {...props}>
      <Table.Header>
        <Table.Row>
          {["選択", "番号", "取引先", "期限", "操作"].map((name) => (
            <Table.Head key={name}>{name}</Table.Head>
          ))}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map(({ id, due }, index) => (
          <Table.Row key={id} selected={index === 0}>
            <Table.Cell>
              <input type="checkbox" aria-label={`${id} を選択`} />
            </Table.Cell>
            <Table.RowHeader fit>{id}</Table.RowHeader>
            <Table.Cell style={{ minWidth: "18rem" }}>
              <button type="button" style={{ position: "relative" }}>
                {id} の取引先を表示
              </button>
            </Table.Cell>
            <Table.Cell fit>{due}</Table.Cell>
            <Table.Cell fit>
              <button type="button">{id} を編集</button>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
      <Table.Footer>
        <Table.Row>
          <Table.Cell colSpan={2}>合計</Table.Cell>
          <Table.Cell colSpan={3}>3 件</Table.Cell>
        </Table.Row>
      </Table.Footer>
    </Table.Root>
  </div>
);

export const Limited = () => <Wide maxHeight="8rem" />;

export function Changing() {
  const [pinnedColumns, setPinnedColumns] = useState(2);
  const [count, setCount] = useState(0);
  const [maxHeight, setMaxHeight] = useState(undefined);
  return (
    <div>
      <Wide pinnedColumns={pinnedColumns} maxHeight={maxHeight} />
      <button type="button" onClick={() => setMaxHeight("8rem")}>
        高さを制限
      </button>
      <button type="button" onClick={() => setPinnedColumns(3)}>
        3 列を固定
      </button>
      <button type="button" onClick={() => setCount(count + 1)}>
        描き直し {count}
      </button>
    </div>
  );
}

export const Empty = () => (
  <Table.Root aria-label="請求書">
    <Table.Header>
      <Table.Row>
        {["番号", "取引先", "金額", "期限"].map((name) => (
          <Table.Head key={name} style={{ minWidth: "12rem" }}>
            {name}
          </Table.Head>
        ))}
      </Table.Row>
    </Table.Header>
    <Table.Body>
      <Table.Empty colSpan={4}>該当する請求書はありません</Table.Empty>
    </Table.Body>
  </Table.Root>
);

/** 行の高さを詰めた表。中に、標準の大きさの表を置く */
export const Small = () => (
  <Table.Root aria-label="外側" size="sm">
    <Table.Header>
      <Table.Row>
        <Table.Head>番号</Table.Head>
        <Table.SortableHead direction="asc">期限</Table.SortableHead>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      <Table.Row>
        <Table.RowHeader>INV-1</Table.RowHeader>
        <Table.Cell>2026/12/28</Table.Cell>
      </Table.Row>
      <Table.Row>
        <Table.RowHeader>INV-2</Table.RowHeader>
        <Table.Cell>
          <Button size="xs">編集</Button>
        </Table.Cell>
      </Table.Row>
      <Table.Row>
        <Table.Cell colSpan={2}>
          <Table.Root aria-label="内側">
            <Table.Header>
              <Table.Row>
                <Table.Head>明細</Table.Head>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              <Table.Row>
                <Table.Cell>1 月分</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Root>
        </Table.Cell>
      </Table.Row>
    </Table.Body>
  </Table.Root>
);
