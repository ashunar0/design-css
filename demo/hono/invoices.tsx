/** @jsxImportSource hono/jsx */
// 請求書の一覧。React 版の見本（demo/invoices）と同じ題材を、signal をそのまま渡す書き方で作る
import { useRef, type Child, type RefObject } from "hono/jsx";
import { computed } from "hono/jsx/signal";
import {
  Badge,
  Button,
  Checkbox,
  DescriptionList,
  Dialog,
  Field,
  Icon,
  IconButton,
  Link,
  Menu,
  Pagination,
  Popover,
  Table,
  Tag,
  Toaster,
  Tooltip,
} from "@design-css/hono";
import { clientName, slashed, statuses, yen, type Invoice } from "../invoices/data";
import "../invoices/invoices.css";
import "./invoices.css";
import { contacts } from "./contacts";
import { EditForm } from "./edit-form";
import { Download, More, Search } from "./icons";
import { ClientCombobox, StatusSelect } from "./pickers";
import * as state from "./state";

type FocusTarget = RefObject<HTMLElement | null>;
const isChecked = (event: Event) => (event.target as HTMLInputElement).checked;

function Filters({ searchInput }: { searchInput: RefObject<HTMLInputElement | null> }) {
  return (
    <search class="filters">
      <Field.Root>
        <Field.Label>検索</Field.Label>
        <Field.Input
          ref={searchInput}
          type="search"
          icon={
            <Icon>
              <Search />
            </Icon>
          }
          placeholder="請求書番号、取引先名"
          value={state.query}
          onInput={(event) => {
            state.query.value = (event.target as HTMLInputElement).value;
            state.moveTo(1);
          }}
        />
      </Field.Root>
      <StatusSelect
        value={state.statusFilter}
        onChange={(value) => {
          state.statusFilter.value = value;
          state.moveTo(1);
        }}
      />
      <ClientCombobox
        label="取引先"
        value={state.clientFilter}
        onChange={(value) => {
          state.clientFilter.value = value;
          state.moveTo(1);
        }}
      />
    </search>
  );
}

function Conditions({ searchInput }: { searchInput: RefObject<HTMLInputElement | null> }) {
  if (state.conditions.value.length === 0) return null;
  return (
    <div class="conditions">
      <Tag.Group aria-label="絞り込みの条件" returnFocusTo={searchInput}>
        {state.conditions.value.map(({ type, label, remove }) => (
          <Tag.Root key={`${type}-${label}`}>
            <Tag.Type>{type}</Tag.Type>
            {label}
            <Tag.Remove
              aria-label={`${type}「${label}」を外す`}
              onClick={() => {
                remove();
                state.moveTo(1);
              }}
            />
          </Tag.Root>
        ))}
      </Tag.Group>
      <Button
        size="sm"
        emphasis="ghost"
        onClick={() => {
          state.clearFilters();
          searchInput.current?.focus();
        }}
      >
        条件をクリア
      </Button>
    </div>
  );
}

function Toolbar({ heading }: { heading: FocusTarget }) {
  return (
    <div class="toolbar">
      <span role="status">
        {computed(() =>
          state.selectedRows.value.length > 0
            ? `${state.selectedRows.value.length} 件を選択中`
            : `${state.count.value} 件`,
        )}
      </span>
      <div class="bulk">
        <Button
          size="sm"
          emphasis="outline"
          disabled={computed(() => state.selectedDrafts.value.length === 0)}
          onClick={() => {
            state.send(state.selectedDrafts.value);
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
          disabled={computed(() => state.selectedRows.value.length === 0)}
          onClick={() => state.confirmDelete(state.selectedRows.value)}
        >
          一括削除
        </Button>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <IconButton size="sm" emphasis="outline" label="CSV を出力" onClick={state.exportCsv}>
              <Icon>
                <Download />
              </Icon>
            </IconButton>
          </Tooltip.Trigger>
          <Tooltip.Content>CSV を出力</Tooltip.Content>
        </Tooltip.Root>
      </div>
    </div>
  );
}

function SortableHead({
  name,
  numeric,
  children,
}: {
  name: state.SortKey;
  numeric?: boolean;
  children: Child;
}) {
  const direction = computed(() =>
    state.sort.value.key === name ? state.sort.value.direction : undefined,
  );
  return (
    <Table.SortableHead numeric={numeric} direction={direction} onSort={() => state.sortBy(name)}>
      {children}
    </Table.SortableHead>
  );
}

function Row({ invoice }: { invoice: Invoice }) {
  const isSelected = computed(() => state.selected.value.includes(invoice.id));
  const status = statuses.find((item) => item.value === invoice.status)!;
  return (
    <Table.Row selected={isSelected}>
      <Table.Cell>
        <Checkbox.Control
          aria-label={`${invoice.id} を選択`}
          checked={isSelected}
          onChange={(event) => state.select(invoice.id, isChecked(event))}
        />
      </Table.Cell>
      <Table.RowHeader fit>{invoice.id}</Table.RowHeader>
      <Table.Cell>
        <Link asChild>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={(event) =>
              state.showClient(invoice.client, event.currentTarget as HTMLElement)
            }
          >
            {clientName(invoice.client)}
          </button>
        </Link>
      </Table.Cell>
      <Table.Cell fit>
        <Badge tone={status.tone}>{status.label}</Badge>
      </Table.Cell>
      <Table.Cell fit>{slashed(invoice.issued)}</Table.Cell>
      <Table.Cell fit>{slashed(invoice.due)}</Table.Cell>
      <Table.Cell numeric fit>
        {yen(invoice.amount)}
      </Table.Cell>
      <Table.Cell align="end" fit>
        <Menu.Root positioning={{ placement: "bottom-end" }}>
          <Menu.Trigger asChild>
            <IconButton size="sm" label={`${invoice.id} の操作`}>
              <Icon>
                <More />
              </Icon>
            </IconButton>
          </Menu.Trigger>
          <Menu.Content>
            <Menu.Item value="edit" onSelect={() => state.edit(invoice)}>
              編集
            </Menu.Item>
            <Menu.Item
              value="send"
              disabled={invoice.status !== "draft"}
              onSelect={() => state.send([invoice])}
            >
              送付
            </Menu.Item>
            <Menu.Separator />
            <Menu.Item value="delete" tone="danger" onSelect={() => state.confirmDelete([invoice])}>
              削除
            </Menu.Item>
          </Menu.Content>
        </Menu.Root>
      </Table.Cell>
    </Table.Row>
  );
}

/** 行の並びが変わったときだけ、描き直される */
function Rows() {
  if (state.rows.value.length === 0)
    return <Table.Empty colspan={8}>該当する請求書はありません</Table.Empty>;
  return (
    <>
      {state.rows.value.map((invoice) => (
        <Row key={invoice.id} invoice={invoice} />
      ))}
    </>
  );
}

function InvoiceTable() {
  const isAll = computed(
    () =>
      state.rows.value.length > 0 && state.selectedRows.value.length === state.rows.value.length,
  );
  return (
    <Table.Root aria-label="請求書" pinnedColumns={2}>
      <Table.Header>
        <Table.Row>
          <Table.Head>
            <Checkbox.Control
              aria-label="このページの請求書をすべて選択"
              checked={isAll}
              indeterminate={computed(() => state.selectedRows.value.length > 0 && !isAll.value)}
              disabled={computed(() => state.rows.value.length === 0)}
              onChange={(event) =>
                (state.selected.value = isChecked(event)
                  ? state.rows.value.map((row) => row.id)
                  : [])
              }
            />
          </Table.Head>
          <SortableHead name="id">請求書番号</SortableHead>
          <Table.Head style={{ minWidth: "14rem" }}>取引先</Table.Head>
          <Table.Head>ステータス</Table.Head>
          <SortableHead name="issued">請求日</SortableHead>
          <SortableHead name="due">支払期限</SortableHead>
          <SortableHead name="amount" numeric>
            金額
          </SortableHead>
          <Table.Head align="end">操作</Table.Head>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        <Rows />
      </Table.Body>
    </Table.Root>
  );
}

function ClientPopover() {
  const contact = computed(() => contacts[state.client.value]!);
  return (
    <Popover.Root
      open={state.isClientOpen}
      anchor={state.clientAnchor}
      onOpenChange={(details) => (state.isClientOpen.value = details.open)}
      positioning={{ placement: "bottom-start" }}
    >
      <Popover.Content>
        <Popover.Title>{computed(() => clientName(state.client.value))}</Popover.Title>
        <DescriptionList class="client">
          <DescriptionList.Item term="担当者">
            {computed(() => contact.value.person)}
          </DescriptionList.Item>
          <DescriptionList.Item term="電話番号">
            {computed(() => contact.value.phone)}
          </DescriptionList.Item>
          <DescriptionList.Item term="メール">
            {computed(() => contact.value.mail)}
          </DescriptionList.Item>
          <DescriptionList.Item term="未入金額">
            {computed(() => yen(state.unpaid.value))}
          </DescriptionList.Item>
        </DescriptionList>
      </Popover.Content>
    </Popover.Root>
  );
}

function EditDialog({ heading }: { heading: FocusTarget }) {
  return (
    <Dialog.Root
      open={state.isEditing}
      onOpenChange={(details) => (state.isEditing.value = details.open)}
      closedby="closerequest"
      returnFocusTo={heading}
      unmountOnExit
    >
      <Dialog.Content>
        <Dialog.CloseButton />
        <Dialog.Title>請求書を編集</Dialog.Title>
        <Dialog.Description>{computed(() => state.editing.value.id)}</Dialog.Description>
        <EditForm />
      </Dialog.Content>
    </Dialog.Root>
  );
}

function DeleteDialog({ heading }: { heading: FocusTarget }) {
  const title = computed(() =>
    state.deleting.value.length === 1
      ? `請求書 ${state.deleting.value[0]?.id} を削除しますか？`
      : `${state.deleting.value.length} 件の請求書を削除しますか？`,
  );
  return (
    <Dialog.Root
      open={state.isDeleting}
      onOpenChange={(details) => (state.isDeleting.value = details.open)}
      role="alertdialog"
      returnFocusTo={heading}
    >
      <Dialog.Content>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Footer>
          <Dialog.CloseTrigger asChild>
            <Button emphasis="outline">キャンセル</Button>
          </Dialog.CloseTrigger>
          <Button tone="danger" onClick={state.remove}>
            削除
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

export function InvoicesPage() {
  const searchInput = useRef<HTMLInputElement>(null);
  // 操作していた行やボタンがなくなったときに、フォーカスを移す
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <div class="invoices">
      <h1 ref={heading} tabindex={-1}>
        請求書
      </h1>
      <Filters searchInput={searchInput} />
      <Conditions searchInput={searchInput} />
      <Toolbar heading={heading} />
      <InvoiceTable />
      <div class="pages">
        <Pagination.Root
          count={state.count}
          pageSize={state.PAGE_SIZE}
          page={state.page}
          onPageChange={(details) => state.moveTo(details.page)}
        />
      </div>
      <ClientPopover />
      <EditDialog heading={heading} />
      <DeleteDialog heading={heading} />
      <Toaster />
    </div>
  );
}
