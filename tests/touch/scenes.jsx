// 入力欄と、押すコンポーネントを並べた見本。React 版と Hono 版の両方で使う
import { Accordion } from "#ui/accordion";
import { Breadcrumbs } from "#ui/breadcrumbs";
import { Button } from "#ui/button";
import { Checkbox } from "#ui/checkbox";
import { Collapsible } from "#ui/collapsible";
import { Combobox } from "#ui/combobox";
import { DatePicker } from "#ui/date-picker";
import { FileUpload } from "#ui/file-upload";
import { Icon } from "#ui/icon";
import { IconButton } from "#ui/icon-button";
import { Input } from "#ui/input";
import { NumberInput } from "#ui/number-input";
import { Pagination } from "#ui/pagination";
import { PasswordInput } from "#ui/password-input";
import { RadioGroup } from "#ui/radio-group";
import { createListCollection, Select } from "#ui/select";
import { SegmentGroup } from "#ui/segment-group";
import { Sidebar } from "#ui/sidebar";
import { Switch } from "#ui/switch";
import { Table } from "#ui/table";
import { Tabs } from "#ui/tabs";
import { Tag } from "#ui/tag";
import { Textarea } from "#ui/textarea";
import { TagsInput } from "#ui/tags-input";
import { PinInput } from "#ui/pin-input";
import { Slider } from "#ui/slider";
import { TimeInput } from "#ui/time-input";
import { Toggle } from "#ui/toggle";
import { ToggleGroup } from "#ui/toggle-group";

const DateField = (props) => (
  <DatePicker.Root {...props}>
    <DatePicker.Control>
      <DatePicker.Input aria-label="日付" />
      <DatePicker.Trigger />
    </DatePicker.Control>
    <DatePicker.Content />
  </DatePicker.Root>
);
const Department = (props) => (
  <Combobox.Root
    collection={createListCollection({ items: ["経理部", "人事部"] })}
    defaultValue={["経理部"]}
    {...props}
  >
    <Combobox.Control>
      <Combobox.Input aria-label="部署" />
      <Combobox.ClearTrigger />
      <Combobox.Trigger />
    </Combobox.Control>
    <Combobox.Content />
  </Combobox.Root>
);

/** 数字と日付の欄 */
export const Fields = () => (
  <div>
    <NumberInput aria-label="金額" />
    <DateField />
  </div>
);

/** すべての種類と大きさの入力欄 */
export const Inputs = () => (
  <div>
    {["xs", "sm", "md", "lg"].map((size) => (
      <div key={size}>
        <Input aria-label="名前" size={size} />
        <Textarea aria-label="備考" size={size} />
        <NumberInput aria-label="金額" size={size} />
        <PasswordInput aria-label="パスワード" size={size} />
        <TimeInput aria-label="時刻" size={size} />
        <TagsInput aria-label="キーワード" size={size} />
        <PinInput aria-label="認証コード" size={size} />
        <DateField size={size} />
        <Department size={size} />
        <Select aria-label="区分" items={["経費"]} defaultValue="経費" size={size} />
      </div>
    ))}
  </div>
);

/** 390px の画面の Dialog の中に、3 つ並べたときの幅。列は、文字に合わせて広がらないようにする */
export const Narrow = () => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
      gap: "8px",
      width: "230px",
    }}
  >
    {["日数", "時間数", "分数"].map((label) => (
      <Select key={label} aria-label={label} items={["28"]} defaultValue="28" size="sm" />
    ))}
  </div>
);

const files = [new File(["a"], "a.pdf")];
/** 押すコンポーネント。大きさを選べるものは、一番小さくする */
export const Targets = () => (
  <main style={{ display: "grid", gap: "24px", padding: "24px" }}>
    <div>
      <Button size="xs">保存</Button>
    </div>
    <div>
      <IconButton size="xs" label="検索">
        <Icon>
          <svg viewBox="0 0 24 24" />
        </Icon>
      </IconButton>
    </div>
    <Checkbox>同意する</Checkbox>
    <div>
      <Checkbox.Control aria-label="選択" />
    </div>
    <Switch>通知する</Switch>
    <RadioGroup label="支払方法" items={["振込", "カード"].map((v) => ({ value: v, label: v }))} />
    <SegmentGroup
      aria-label="表示"
      size="xs"
      items={["日", "週"].map((v) => ({ value: v, label: v }))}
    />
    <div>
      <Toggle size="xs">自分</Toggle>
    </div>
    <ToggleGroup.Root aria-label="操作" size="xs">
      <ToggleGroup.Item value="a">左</ToggleGroup.Item>
      <ToggleGroup.Item value="b" label="検索">
        <Icon>
          <svg viewBox="0 0 24 24" />
        </Icon>
      </ToggleGroup.Item>
    </ToggleGroup.Root>
    <div>
      <Tag.Root>
        経理部
        <Tag.Remove aria-label="経理部を外す" />
      </Tag.Root>
    </div>
    <PasswordInput aria-label="パスワード" size="xs" />
    <DateField size="xs" />
    <Department size="xs" />
    <Select aria-label="区分" items={["経費"]} defaultValue="経費" size="xs" clearable />
    <Pagination.Root count={100} pageSize={10}>
      <Pagination.PrevTrigger />
      <Pagination.Items />
      <Pagination.NextTrigger />
    </Pagination.Root>
    <Tabs.Root defaultValue="a">
      <Tabs.List aria-label="表示">
        <Tabs.Trigger value="a">一覧</Tabs.Trigger>
        <Tabs.Trigger value="b">集計</Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>
    <Collapsible.Root>
      <Collapsible.Trigger>詳細条件</Collapsible.Trigger>
    </Collapsible.Root>
    <Accordion.Root>
      <Accordion.Item value="a">
        <Accordion.ItemTrigger>締め日はいつですか</Accordion.ItemTrigger>
      </Accordion.Item>
    </Accordion.Root>
    <Breadcrumbs>
      <Breadcrumbs.Item href="#a">ホーム</Breadcrumbs.Item>
      <Breadcrumbs.Item current>経費</Breadcrumbs.Item>
    </Breadcrumbs>
    <Sidebar.Content size="sm">
      <Sidebar.Group>
        <Sidebar.MenuItem>
          <Sidebar.MenuButton href="#a">請求書</Sidebar.MenuButton>
        </Sidebar.MenuItem>
      </Sidebar.Group>
    </Sidebar.Content>
    <Table.Root aria-label="請求書">
      <Table.Header>
        <Table.Row>
          <Table.Head>
            <Checkbox.Control aria-label="すべて選択" />
          </Table.Head>
          <Table.SortableHead>番号</Table.SortableHead>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        <Table.Row>
          <Table.Cell>
            <Checkbox.Control aria-label="1 を選択" />
          </Table.Cell>
          <Table.Cell>1</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table.Root>
    <Slider aria-label="音量" />
    <TagsInput aria-label="キーワード" size="xs" defaultValue={["経費"]} />
    <FileUpload aria-label="領収書" acceptedFiles={files} />
  </main>
);
