// Table の見本。Checkbox の Hono 版とは別に確かめられるように、選択には素の <input type="checkbox"> を使う
import { Button, Table } from "ui";
import { classes, useDirect, useState } from "lib";

const rows = [
  {
    id: "INV-0128",
    client: "株式会社サンプル商事",
    status: "承認待ち",
    due: "2027/01/31",
    amount: 1280000,
  },
  {
    id: "INV-0127",
    client: "サンプル製作所",
    status: "入金済み",
    due: "2026/12/28",
    amount: 96800,
  },
  {
    id: "INV-0126",
    client: "サンプル物流株式会社",
    status: "期限超過",
    due: "2026/12/20",
    amount: 452100,
  },
  {
    id: "INV-0125",
    client: "合同会社サンプル",
    status: "下書き",
    due: "2027/01/10",
    amount: 30000,
  },
];

function Tables() {
  return (
    <div>
      <Table.Root aria-label="標準" emphasis="outline" {...classes("table")}>
        <Table.Header>
          <Table.Row>
            <Table.Head fit>番号</Table.Head>
            <Table.SortableHead direction="asc">取引先</Table.SortableHead>
            <Table.SortableHead direction="desc" numeric>
              金額
            </Table.SortableHead>
            <Table.SortableHead align="center">期限</Table.SortableHead>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row selected>
            <Table.RowHeader fit>INV-0128</Table.RowHeader>
            <Table.Cell>サンプル商事</Table.Cell>
            <Table.Cell numeric>1,280,000</Table.Cell>
            <Table.Cell align="center">2027/01/31</Table.Cell>
          </Table.Row>
          <Table.Row selected={false}>
            <Table.Cell colSpan={4} rowSpan={1}>
              まとめたセル
            </Table.Cell>
          </Table.Row>
        </Table.Body>
        <Table.Footer>
          <Table.Row>
            <Table.Cell colSpan={2}>合計</Table.Cell>
            <Table.Cell numeric>1,280,000</Table.Cell>
            <Table.Cell />
          </Table.Row>
        </Table.Footer>
      </Table.Root>
      <Table.Root aria-label="該当なし" pinnedColumns={1} maxHeight="16rem">
        <Table.Header>
          <Table.Row>
            {["番号", "取引先", "金額", "期限", "操作"].map((name) => (
              <Table.Head key={name}>{name}</Table.Head>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Empty colSpan={5}>該当する請求書はありません</Table.Empty>
        </Table.Body>
      </Table.Root>
    </div>
  );
}

/** HTML を比べる見本 */
export const markup = { Tables };

const Heads = () => (
  <>
    <Table.Head>請求書番号</Table.Head>
    <Table.Head style={{ minWidth: "12rem" }}>取引先</Table.Head>
    <Table.Head>ステータス</Table.Head>
    <Table.Head>支払期限</Table.Head>
    <Table.Head numeric>金額</Table.Head>
    <Table.Head>操作</Table.Head>
  </>
);
const Cells = ({ row }) => (
  <>
    <Table.RowHeader fit>{row.id}</Table.RowHeader>
    <Table.Cell>{row.client}</Table.Cell>
    <Table.Cell fit>{row.status}</Table.Cell>
    <Table.Cell fit>{row.due}</Table.Cell>
    <Table.Cell numeric fit>
      {row.amount}
    </Table.Cell>
    <Table.Cell fit>
      <Button size="sm" aria-label={`${row.id} を編集`}>
        編集
      </Button>
    </Table.Cell>
  </>
);

/** 並べ替えと選択 */
function Sortable() {
  const [sort, setSort] = useState({ key: "due", direction: "asc" });
  const [selected, setSelected] = useState(["INV-0127"]);
  const sorted = [...rows].sort(
    (a, b) => (a[sort.key] < b[sort.key] ? -1 : 1) * (sort.direction === "asc" ? 1 : -1),
  );
  const head = (key) => ({
    direction: sort.key === key ? sort.direction : undefined,
    onSort: () =>
      setSort({ key, direction: sort.key === key && sort.direction === "asc" ? "desc" : "asc" }),
  });
  return (
    <Table.Root aria-label="並べ替えと選択">
      <Table.Header>
        <Table.Row>
          <Table.Head>選択</Table.Head>
          <Table.SortableHead {...head("id")}>請求書番号</Table.SortableHead>
          <Table.SortableHead {...head("due")}>支払期限</Table.SortableHead>
          <Table.SortableHead numeric {...head("amount")}>
            金額
          </Table.SortableHead>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {sorted.map((row) => (
          <Table.Row key={row.id} selected={selected.includes(row.id)}>
            <Table.Cell>
              <input
                type="checkbox"
                aria-label={`${row.id} を選択`}
                checked={selected.includes(row.id)}
                onChange={() =>
                  setSelected((all) =>
                    all.includes(row.id) ? all.filter((id) => id !== row.id) : [...all, row.id],
                  )
                }
              />
            </Table.Cell>
            <Table.RowHeader fit>{row.id}</Table.RowHeader>
            <Table.Cell fit>{row.due}</Table.Cell>
            <Table.Cell numeric fit>
              {row.amount}
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}

/** 列の固定と横スクロール。selected を変えて、スクロールしたまま描き直す */
function Pinned() {
  const [selected, setSelected] = useState(["INV-0127"]);
  const [maxHeight, setMaxHeight] = useState(undefined);
  const [pinnedColumns, setPinnedColumns] = useState(2);
  return (
    <div>
      <div data-testid="frame" style={{ width: "28rem" }}>
        <Table.Root aria-label="列の固定" pinnedColumns={pinnedColumns} maxHeight={maxHeight}>
          <Table.Header>
            <Table.Row>
              <Table.Head>選択</Table.Head>
              <Heads />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {rows.map((row) => (
              <Table.Row key={row.id} selected={selected.includes(row.id)}>
                <Table.Cell>
                  <input
                    type="checkbox"
                    aria-label={`${row.id} を固定した列で選択`}
                    checked={selected.includes(row.id)}
                    onChange={() =>
                      setSelected((all) =>
                        all.includes(row.id) ? all.filter((id) => id !== row.id) : [...all, row.id],
                      )
                    }
                  />
                </Table.Cell>
                <Cells row={row} />
              </Table.Row>
            ))}
          </Table.Body>
          <Table.Footer>
            <Table.Row>
              <Table.Cell colSpan={2}>合計</Table.Cell>
              <Table.Cell colSpan={5} />
            </Table.Row>
          </Table.Footer>
        </Table.Root>
      </div>
      <button type="button" onClick={() => setMaxHeight("8rem")}>
        高さを制限
      </button>
      <button type="button" onClick={() => setPinnedColumns(1)}>
        1 列だけ固定
      </button>
      <button type="button" onClick={() => setPinnedColumns(3)}>
        3 列を固定
      </button>
    </div>
  );
}

function Behavior() {
  return (
    <main style={{ display: "grid", gap: "2rem", padding: "2rem" }}>
      <Sortable />
      <Pinned />
    </main>
  );
}

/** Hono では、signal をそのまま渡す */
function Direct() {
  const [selected, setSelected] = useDirect(false);
  const [direction, setDirection] = useDirect("asc");
  const cells = ["2026-10-31", "未入金", "営業部", "振込", "サンプル商事"];
  return (
    <main style={{ padding: "2rem" }}>
      <div style={{ width: "300px" }}>
        <Table.Root aria-label="請求書" pinnedColumns={1}>
          <Table.Header>
            <Table.Row>
              <Table.SortableHead direction={direction} onSort={() => setDirection("desc")}>
                番号
              </Table.SortableHead>
              {["支払期限", "状態", "部署", "方法", "取引先"].map((name) => (
                <Table.Head key={name}>{name}</Table.Head>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row selected={selected} data-testid="selectable">
              <Table.Cell>INV-0001</Table.Cell>
              {cells.map((cell) => (
                <Table.Cell key={cell} fit>
                  {cell}
                </Table.Cell>
              ))}
            </Table.Row>
          </Table.Body>
        </Table.Root>
      </div>
      <button onClick={() => setSelected(true)}>選択</button>
      <button onClick={() => setSelected(false)}>選択を解除</button>
      <button onClick={() => setDirection(undefined)}>並べ替えを解除</button>
    </main>
  );
}

/** 操作を確かめる画面 */
export const scenes = { Behavior, Direct };
