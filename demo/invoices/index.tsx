import { useRef, useState, type RefObject } from "react";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  Field,
  Icon,
  IconButton,
  Menu,
  Pagination,
  Table,
  Tag,
  Toaster,
  toaster,
  type SortDirection,
} from "@design-css/react";
import { more, search } from "../icons";
import {
  clientName,
  invoices as initial,
  slashed,
  statuses,
  yen,
  type Invoice,
  type Status,
} from "./data";
import { EditDialog } from "./edit-dialog";
import "./invoices.css";
import { ClientCombobox, StatusSelect } from "./pickers";

const PAGE_SIZE = 10;
type SortKey = "id" | "issued" | "due" | "amount";
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 800));

function DeleteDialog({
  targets,
  returnFocusTo,
  onClose,
  onDelete,
}: {
  targets: Invoice[];
  returnFocusTo: RefObject<HTMLElement | null>;
  onClose: () => void;
  onDelete: () => void;
}) {
  // 閉じるアニメーションの間も、同じ文を表示する
  const [shown, setShown] = useState(targets);
  if (targets.length > 0 && targets !== shown) setShown(targets);
  const [first] = shown;
  return (
    <Dialog.Root
      open={targets.length > 0}
      onOpenChange={onClose}
      role="alertdialog"
      returnFocusTo={returnFocusTo}
    >
      <Dialog.Content>
        <Dialog.Title>
          {shown.length === 1
            ? `請求書 ${first?.id} を削除しますか？`
            : `${shown.length} 件の請求書を削除しますか？`}
        </Dialog.Title>
        <Dialog.Description>取引先も請求書を閲覧できなくなります。</Dialog.Description>
        <Dialog.Footer>
          <Dialog.CloseTrigger asChild>
            <Button emphasis="outline">キャンセル</Button>
          </Dialog.CloseTrigger>
          <Button tone="danger" onClick={onDelete}>
            削除
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function InvoicesPage() {
  const [invoices, setInvoices] = useState(initial);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status[]>([]);
  const [clientFilter, setClientFilter] = useState<string[]>([]);
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: "issued",
    direction: "desc",
  });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [deleting, setDeleting] = useState<Invoice[]>([]);
  const searchInput = useRef<HTMLInputElement>(null);
  // 操作していた行やボタンがなくなったときに、フォーカスを移す
  const heading = useRef<HTMLHeadingElement>(null);

  const filtered = invoices
    .filter(
      (invoice) =>
        (statusFilter.length === 0 || statusFilter.includes(invoice.status)) &&
        (clientFilter.length === 0 || clientFilter.includes(invoice.client)) &&
        `${invoice.id} ${clientName(invoice.client)}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .toSorted((a, b) => {
      const order = a[sort.key] < b[sort.key] ? -1 : a[sort.key] > b[sort.key] ? 1 : 0;
      return (sort.direction === "asc" ? order : -order) || (a.id < b.id ? 1 : -1);
    });
  const pageCount = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1);
  const current = Math.min(page, pageCount);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const selectedRows = rows.filter((row) => selected.includes(row.id));
  const selectedDrafts = selectedRows.filter((row) => row.status === "draft");

  // 条件やページを変えたら、見えていない行を選択したままにしない
  const moveTo = (next: number) => {
    setPage(next);
    setSelected([]);
  };
  const filter = (apply: () => void) => {
    apply();
    moveTo(1);
  };
  const conditions = [
    ...statuses
      .filter((status) => statusFilter.includes(status.value))
      .map((status) => ({
        type: "ステータス",
        label: status.label,
        remove: () => setStatusFilter(statusFilter.filter((value) => value !== status.value)),
      })),
    ...clientFilter.map((client) => ({
      type: "取引先",
      label: clientName(client),
      remove: () => setClientFilter(clientFilter.filter((value) => value !== client)),
    })),
  ];
  const clear = () =>
    filter(() => {
      setQuery("");
      setStatusFilter([]);
      setClientFilter([]);
      searchInput.current?.focus();
    });

  const head = (key: SortKey) => ({
    direction: sort.key === key ? sort.direction : undefined,
    onSort: () => {
      setSort({ key, direction: sort.key === key && sort.direction === "asc" ? "desc" : "asc" });
      moveTo(1);
    },
  });

  const update = (ids: string[], values: Partial<Invoice>) =>
    setInvoices((all) =>
      all.map((invoice) => (ids.includes(invoice.id) ? { ...invoice, ...values } : invoice)),
    );

  const send = (targets: Invoice[]) => {
    update(
      targets.map((target) => target.id),
      { status: "sent" },
    );
    setSelected([]);
    toaster.success({
      title:
        targets.length === 1
          ? `${targets[0]?.id} を送付しました`
          : `${targets.length} 件の請求書を送付しました`,
    });
  };

  const save = async (invoice: Invoice) => {
    await wait();
    update([invoice.id], invoice);
    setEditing(null);
    toaster.success({ title: `${invoice.id} を保存しました` });
  };

  const remove = () => {
    const removed = deleting;
    const ids = removed.map((target) => target.id);
    setInvoices(invoices.filter((invoice) => !ids.includes(invoice.id)));
    setSelected([]);
    setDeleting([]);
    toaster.create({
      title:
        ids.length === 1 ? `${ids[0]} を削除しました` : `${ids.length} 件の請求書を削除しました`,
      action: { label: "元に戻す", onClick: () => setInvoices((all) => [...all, ...removed]) },
    });
  };

  return (
    <div className="invoices">
      <h1 ref={heading} tabIndex={-1}>
        請求書
      </h1>
      <search className="filters">
        <Field.Root>
          <Field.Label>検索</Field.Label>
          <Field.Input
            ref={searchInput}
            type="search"
            icon={<Icon>{search}</Icon>}
            placeholder="請求書番号、取引先名"
            value={query}
            onChange={(event) => filter(() => setQuery(event.target.value))}
          />
        </Field.Root>
        <StatusSelect
          value={statusFilter}
          onChange={(value) => filter(() => setStatusFilter(value))}
        />
        <ClientCombobox
          label="取引先"
          multiple
          value={clientFilter}
          onValueChange={(details) => filter(() => setClientFilter(details.value))}
        />
      </search>
      {conditions.length > 0 && (
        <div className="conditions">
          <Tag.Group aria-label="絞り込みの条件" returnFocusTo={searchInput}>
            {conditions.map(({ type, label, remove }) => (
              <Tag.Root key={`${type}-${label}`}>
                <Tag.Type>{type}</Tag.Type>
                {label}
                <Tag.Remove
                  aria-label={`${type}「${label}」を外す`}
                  onClick={() => filter(remove)}
                />
              </Tag.Root>
            ))}
          </Tag.Group>
          <Button size="sm" emphasis="ghost" onClick={clear}>
            条件をクリア
          </Button>
        </div>
      )}
      <div className="toolbar">
        <span role="status">
          {selectedRows.length > 0 ? `${selectedRows.length} 件を選択中` : `${filtered.length} 件`}
        </span>
        <div className="bulk">
          <Button
            size="sm"
            emphasis="outline"
            disabled={selectedDrafts.length === 0}
            onClick={() => {
              send(selectedDrafts);
              // 選択を解除するとボタンが無効になるので、見出しにフォーカスを移す
              heading.current?.focus();
            }}
          >
            一括送付
          </Button>
          <Button
            size="sm"
            emphasis="outline"
            tone="danger"
            disabled={selectedRows.length === 0}
            onClick={() => setDeleting(selectedRows)}
          >
            一括削除
          </Button>
        </div>
      </div>
      <Table.Root aria-label="請求書" pinnedColumns={2}>
        <Table.Header>
          <Table.Row>
            <Table.Head>
              <Checkbox.Control
                aria-label="このページの請求書をすべて選択"
                checked={rows.length > 0 && selectedRows.length === rows.length}
                indeterminate={selectedRows.length > 0 && selectedRows.length < rows.length}
                disabled={rows.length === 0}
                onChange={(event) =>
                  setSelected(event.target.checked ? rows.map((row) => row.id) : [])
                }
              />
            </Table.Head>
            <Table.SortableHead {...head("id")}>請求書番号</Table.SortableHead>
            <Table.Head style={{ minWidth: "14rem" }}>取引先</Table.Head>
            <Table.Head>ステータス</Table.Head>
            <Table.SortableHead {...head("issued")}>請求日</Table.SortableHead>
            <Table.SortableHead {...head("due")}>支払期限</Table.SortableHead>
            <Table.SortableHead numeric {...head("amount")}>
              金額
            </Table.SortableHead>
            <Table.Head align="end">操作</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.length === 0 && <Table.Empty colSpan={8}>該当する請求書はありません</Table.Empty>}
          {rows.map((row) => {
            const status = statuses.find((item) => item.value === row.status)!;
            return (
              <Table.Row key={row.id} selected={selected.includes(row.id)}>
                <Table.Cell>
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
                </Table.Cell>
                <Table.RowHeader fit>{row.id}</Table.RowHeader>
                <Table.Cell>{clientName(row.client)}</Table.Cell>
                <Table.Cell fit>
                  <Badge tone={status.tone}>{status.label}</Badge>
                </Table.Cell>
                <Table.Cell fit>{slashed(row.issued)}</Table.Cell>
                <Table.Cell fit>{slashed(row.due)}</Table.Cell>
                <Table.Cell numeric fit>
                  {yen(row.amount)}
                </Table.Cell>
                <Table.Cell align="end" fit>
                  <Menu.Root positioning={{ placement: "bottom-end" }}>
                    <Menu.Trigger asChild>
                      <IconButton size="sm" label={`${row.id} の操作`}>
                        <Icon>{more}</Icon>
                      </IconButton>
                    </Menu.Trigger>
                    <Menu.Content>
                      <Menu.Item value="edit" onSelect={() => setEditing(row)}>
                        編集
                      </Menu.Item>
                      <Menu.Item
                        value="send"
                        disabled={row.status !== "draft"}
                        onSelect={() => send([row])}
                      >
                        送付
                      </Menu.Item>
                      <Menu.Separator />
                      <Menu.Item value="delete" tone="danger" onSelect={() => setDeleting([row])}>
                        削除
                      </Menu.Item>
                    </Menu.Content>
                  </Menu.Root>
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table.Body>
      </Table.Root>
      <div className="pages">
        <Pagination.Root
          count={filtered.length}
          pageSize={PAGE_SIZE}
          page={current}
          onPageChange={(details) => moveTo(details.page)}
        />
      </div>
      <EditDialog
        invoice={editing}
        returnFocusTo={heading}
        onClose={() => setEditing(null)}
        onSave={save}
      />
      <DeleteDialog
        targets={deleting}
        returnFocusTo={heading}
        onClose={() => setDeleting([])}
        onDelete={remove}
      />
      <Toaster />
    </div>
  );
}
