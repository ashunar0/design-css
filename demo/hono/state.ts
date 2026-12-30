// 請求書の一覧の状態。画面の部品には、signal のまま渡す
import { computed, signal } from "hono/jsx/signal";
import { toaster, type SortDirection } from "@design-css/hono";
import {
  clientName,
  invoices as initial,
  statuses,
  type Invoice,
  type Status,
} from "../invoices/data";

export const PAGE_SIZE = 10;
export type SortKey = "id" | "issued" | "due" | "amount";

const invoices = signal(initial);

export const query = signal("");
export const statusFilter = signal<Status[]>([]);
export const clientFilter = signal<string[]>([]);
export const sort = signal<{ key: SortKey; direction: SortDirection }>({
  key: "issued",
  direction: "desc",
});
const requestedPage = signal(1);
export const selected = signal<string[]>([]);

export const filtered = computed(() => {
  const { key, direction } = sort.value;
  const text = query.value.trim().toLowerCase();
  return invoices.value
    .filter(
      (invoice) =>
        (statusFilter.value.length === 0 || statusFilter.value.includes(invoice.status)) &&
        (clientFilter.value.length === 0 || clientFilter.value.includes(invoice.client)) &&
        `${invoice.id} ${clientName(invoice.client)}`.toLowerCase().includes(text),
    )
    .toSorted((a, b) => {
      const order = a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0;
      return (direction === "asc" ? order : -order) || (a.id < b.id ? 1 : -1);
    });
});
export const count = computed(() => filtered.value.length);
export const page = computed(() =>
  Math.min(requestedPage.value, Math.max(Math.ceil(count.value / PAGE_SIZE), 1)),
);
export const rows = computed(() =>
  filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
);
export const selectedRows = computed(() =>
  rows.value.filter((row) => selected.value.includes(row.id)),
);
export const selectedDrafts = computed(() =>
  selectedRows.value.filter((row) => row.status === "draft"),
);

/** ページを移る。見えていない行を選択したままにしない */
export function moveTo(next: number) {
  requestedPage.value = next;
  selected.value = [];
}

export function sortBy(key: SortKey) {
  const { key: current, direction } = sort.value;
  sort.value = { key, direction: key === current && direction === "asc" ? "desc" : "asc" };
  moveTo(1);
}

export function clearFilters() {
  query.value = "";
  statusFilter.value = [];
  clientFilter.value = [];
  moveTo(1);
}

export const conditions = computed(() => [
  ...statuses
    .filter((status) => statusFilter.value.includes(status.value))
    .map((status) => ({
      type: "ステータス",
      label: status.label,
      remove: () =>
        (statusFilter.value = statusFilter.value.filter((value) => value !== status.value)),
    })),
  ...clientFilter.value.map((client) => ({
    type: "取引先",
    label: clientName(client),
    remove: () => (clientFilter.value = clientFilter.value.filter((value) => value !== client)),
  })),
]);

export const select = (id: string, isSelected: boolean) =>
  void (selected.value = isSelected
    ? [...selected.value, id]
    : selected.value.filter((other) => other !== id));

function update(ids: string[], values: Partial<Invoice>) {
  invoices.value = invoices.value.map((invoice) =>
    ids.includes(invoice.id) ? { ...invoice, ...values } : invoice,
  );
}

export function send(targets: Invoice[]) {
  update(
    targets.map((target) => target.id),
    { status: "sent" },
  );
  selected.value = [];
  toaster.success({
    title:
      targets.length === 1
        ? `${targets[0]?.id} を送付しました`
        : `${targets.length} 件の請求書を送付しました`,
  });
}

// 編集。閉じるアニメーションの間も同じ請求書を表示するので、開閉とは別に持つ
export const editing = signal(initial[0]!);
export const isEditing = signal(false);

export function edit(invoice: Invoice) {
  editing.value = invoice;
  isEditing.value = true;
}

export async function save(invoice: Invoice) {
  await new Promise((resolve) => setTimeout(resolve, 800));
  update([invoice.id], invoice);
  isEditing.value = false;
  toaster.success({ title: `${invoice.id} を保存しました` });
}

// 削除
export const deleting = signal<Invoice[]>([]);
export const isDeleting = signal(false);

export function confirmDelete(targets: Invoice[]) {
  deleting.value = targets;
  isDeleting.value = true;
}

export function remove() {
  const removed = deleting.value;
  invoices.value = invoices.value.filter((invoice) => !removed.includes(invoice));
  selected.value = [];
  isDeleting.value = false;
  toaster.create({
    title:
      removed.length === 1
        ? `${removed[0]?.id} を削除しました`
        : `${removed.length} 件の請求書を削除しました`,
    action: {
      label: "元に戻す",
      onClick: () => (invoices.value = [...invoices.value, ...removed]),
    },
  });
}

// 取引先の情報。押した取引先名の近くに 1 つだけ表示する
export const client = signal(initial[0]!.client);
export const clientAnchor = signal<HTMLElement | null>(null);
export const isClientOpen = signal(false);
export const unpaid = computed(() =>
  invoices.value
    .filter(
      (invoice) =>
        invoice.client === client.value &&
        (invoice.status === "sent" || invoice.status === "overdue"),
    )
    .reduce((total, invoice) => total + invoice.amount, 0),
);

export function showClient(value: string, anchor: HTMLElement) {
  client.value = value;
  clientAnchor.value = anchor;
  isClientOpen.value = true;
}

export function exportCsv() {
  const lines = filtered.value.map((invoice) =>
    [
      invoice.id,
      clientName(invoice.client),
      statuses.find((status) => status.value === invoice.status)?.label,
      invoice.issued,
      invoice.due,
      invoice.amount,
    ].join(","),
  );
  const csv = ["請求書番号,取引先,ステータス,請求日,支払期限,金額", ...lines].join("\r\n");
  // 先頭の BOM がないと、Excel で文字化けする
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: "請求書.csv" }).click();
  URL.revokeObjectURL(url);
  toaster.success({ title: `${lines.length} 件を出力しました` });
}
