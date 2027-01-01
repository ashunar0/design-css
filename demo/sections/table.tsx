import { useState, type ComponentProps } from "react";
import { Badge, Checkbox, Table, type BadgeTone, type SortDirection } from "@design-css/react";
import { Item } from "../item";

type Row = {
  id: string;
  client: string;
  note?: string;
  status: [BadgeTone, string];
  due: string;
  amount: number;
};
const rows: Row[] = [
  {
    id: "INV-0128",
    client: "株式会社サンプル商事",
    note: "東日本営業本部",
    status: ["warning", "承認待ち"],
    due: "2027/01/31",
    amount: 1280000,
  },
  {
    id: "INV-0127",
    client: "サンプル製作所",
    status: ["success", "入金済み"],
    due: "2026/12/28",
    amount: 96800,
  },
  {
    id: "INV-0126",
    client: "サンプル物流株式会社",
    note: "請求先は本社",
    status: ["danger", "期限超過"],
    due: "2026/12/20",
    amount: 452100,
  },
  {
    id: "INV-0125",
    client: "合同会社サンプル",
    status: ["neutral", "下書き"],
    due: "2027/01/10",
    amount: 30000,
  },
];
const yen = (value: number) => `¥${value.toLocaleString("ja-JP")}`;

const Cells = ({ row }: { row: Row }) => (
  <>
    <Table.RowHeader fit>{row.id}</Table.RowHeader>
    <Table.Cell>
      {row.client}
      {row.note && <div className="note">{row.note}</div>}
    </Table.Cell>
    <Table.Cell fit>
      <Badge tone={row.status[0]}>{row.status[1]}</Badge>
    </Table.Cell>
    <Table.Cell fit>{row.due}</Table.Cell>
    <Table.Cell numeric fit>
      {yen(row.amount)}
    </Table.Cell>
  </>
);

const Heads = () => (
  <>
    <Table.Head>請求書番号</Table.Head>
    <Table.Head style={{ minWidth: "12rem" }}>取引先</Table.Head>
    <Table.Head>ステータス</Table.Head>
    <Table.Head>支払期限</Table.Head>
    <Table.Head numeric>金額</Table.Head>
  </>
);

function BasicTable({
  repeat = 1,
  ...props
}: ComponentProps<typeof Table.Root> & { repeat?: number }) {
  return (
    <Table.Root {...props}>
      <Table.Header>
        <Table.Row>
          <Heads />
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {Array.from({ length: repeat }, (_, index) =>
          rows.map((row) => (
            <Table.Row key={`${index}-${row.id}`}>
              <Cells row={row} />
            </Table.Row>
          )),
        )}
      </Table.Body>
      <Table.Footer>
        <Table.Row>
          <Table.Cell colSpan={4}>合計</Table.Cell>
          <Table.Cell numeric>
            {yen(rows.reduce((sum, row) => sum + row.amount, 0) * repeat)}
          </Table.Cell>
        </Table.Row>
      </Table.Footer>
    </Table.Root>
  );
}

/** 選択の Checkbox と請求書番号を固定する。2 行目は選択中 */
function PinnedTable({
  repeat = 1,
  ...props
}: ComponentProps<typeof Table.Root> & { repeat?: number }) {
  return (
    <Table.Root pinnedColumns={2} {...props}>
      <Table.Header>
        <Table.Row>
          <Table.Head>
            <Checkbox.Control aria-label="すべて選択" />
          </Table.Head>
          <Heads />
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {Array.from({ length: repeat }, (_, index) =>
          rows.map((row, i) => (
            <Table.Row key={`${index}-${row.id}`} selected={i === 1}>
              <Table.Cell>
                <Checkbox.Control aria-label={`${row.id} を選択`} defaultChecked={i === 1} />
              </Table.Cell>
              <Cells row={row} />
            </Table.Row>
          )),
        )}
      </Table.Body>
      <Table.Footer>
        <Table.Row>
          <Table.Cell colSpan={2}>合計</Table.Cell>
          <Table.Cell colSpan={3} />
          <Table.Cell numeric>
            {yen(rows.reduce((sum, row) => sum + row.amount, 0) * repeat)}
          </Table.Cell>
        </Table.Row>
      </Table.Footer>
    </Table.Root>
  );
}

type SortKey = "id" | "due" | "amount";

function SortableTable() {
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: "due",
    direction: "asc",
  });
  const [selected, setSelected] = useState(["INV-0127"]);
  const sorted = rows.toSorted(
    (a, b) => (a[sort.key] < b[sort.key] ? -1 : 1) * (sort.direction === "asc" ? 1 : -1),
  );
  const head = (key: SortKey) => ({
    direction: sort.key === key ? sort.direction : undefined,
    onSort: () =>
      setSort({ key, direction: sort.key === key && sort.direction === "asc" ? "desc" : "asc" }),
  });
  return (
    <Table.Root aria-label="並べ替えと選択">
      <Table.Header>
        <Table.Row>
          <Table.Head>
            <Checkbox.Root>
              <Checkbox.Control
                aria-label="すべて選択"
                checked={selected.length === rows.length}
                indeterminate={selected.length > 0 && selected.length < rows.length}
                onChange={(event) =>
                  setSelected(event.target.checked ? rows.map((row) => row.id) : [])
                }
              />
            </Checkbox.Root>
          </Table.Head>
          <Table.SortableHead {...head("id")}>請求書番号</Table.SortableHead>
          <Table.Head style={{ minWidth: "12rem" }}>取引先</Table.Head>
          <Table.Head>ステータス</Table.Head>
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
              <Checkbox.Root>
                <Checkbox.Control
                  aria-label={`${row.id} を選択`}
                  checked={selected.includes(row.id)}
                  onChange={(event) =>
                    setSelected(
                      event.target.checked
                        ? [...selected, row.id]
                        : selected.filter((id) => id !== row.id),
                    )
                  }
                />
              </Checkbox.Root>
            </Table.Cell>
            <Cells row={row} />
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}

export function TableSection() {
  return (
    <section id="table">
      <h2>Table</h2>
      <Item title="標準">
        <BasicTable aria-label="請求書" />
      </Item>
      <Item title="並べ替えと選択">
        <SortableTable />
      </Item>
      <Item title="plain">
        <BasicTable aria-label="請求書（plain）" emphasis="plain" />
      </Item>
      <Item title="outline">
        <BasicTable aria-label="請求書（outline）" emphasis="outline" />
      </Item>
      <Item title="見出しの固定">
        <BasicTable aria-label="見出しの固定" repeat={3} maxHeight="16rem" />
      </Item>
      <Item title="列の固定（plain）">
        <div className="narrow-table">
          <PinnedTable aria-label="列の固定（plain）" emphasis="plain" />
        </div>
      </Item>
      <Item title="列の固定（outline）">
        <div className="narrow-table">
          <PinnedTable aria-label="列の固定（outline）" emphasis="outline" />
        </div>
      </Item>
      <Item title="列と見出しの固定">
        <div className="narrow-table">
          <PinnedTable aria-label="列と見出しの固定" repeat={3} maxHeight="16rem" />
        </div>
      </Item>
      <Item title="固定した列が広い場合">
        <div className="narrow-table">
          <PinnedTable aria-label="固定した列が広い" pinnedColumns={3} />
        </div>
      </Item>
      <Item title="該当なし">
        <Table.Root aria-label="該当なし" pinnedColumns={1}>
          <Table.Header>
            <Table.Row>
              <Heads />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Empty colSpan={5}>該当する請求書はありません</Table.Empty>
          </Table.Body>
        </Table.Root>
      </Item>
      <Item title='size="sm"'>
        <BasicTable aria-label="請求書（sm）" size="sm" />
      </Item>
      <Item title='size="sm"（列の固定、outline）'>
        <div className="narrow-table">
          <PinnedTable aria-label="請求書（sm、列の固定）" size="sm" emphasis="outline" />
        </div>
      </Item>
    </section>
  );
}
