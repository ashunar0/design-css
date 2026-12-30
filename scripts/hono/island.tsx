/** @jsxImportSource hono/jsx */
// アイランドの書き方。状態は signal で持ち、.value を部品に渡す
import { computed, signal, type ReadonlySignal } from "hono/jsx/signal";
import {
  Button,
  Combobox,
  createListCollection,
  Dialog,
  Field,
  Menu,
  Pagination,
  Progress,
  Select,
  Tabs,
  Tag,
} from "@design-css/hono";

/** signal を .value で読まずに、そのまま渡す。値が変わっても、部品は描き直されない */
function Direct() {
  const tab = signal<string | undefined>("a");
  const fruit = signal<string | null>("りんご");
  const fruits = signal(["りんご", "みかん"]);
  const disabled = signal(false);
  const open = signal(false);
  return (
    <section aria-label="signal をそのまま渡す">
      <Tabs.Root value={tab} onValueChange={(details) => (tab.value = details.value)}>
        <Tabs.List aria-label="そのまま渡す Tabs">
          <Tabs.Trigger value="a">A</Tabs.Trigger>
          <Tabs.Trigger value="b">B</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="a">A の中身</Tabs.Content>
        <Tabs.Content value="b">B の中身</Tabs.Content>
      </Tabs.Root>
      <Select
        aria-label="果物"
        items={fruits}
        value={fruit}
        disabled={disabled}
        open={open}
        onOpenChange={(details) => (open.value = details.open)}
        placeholder="未選択"
        onValueChange={(details) => (fruit.value = details.value)}
      />
      <output data-testid="direct">
        {tab} {fruit}
      </output>
      <button onClick={() => (tab.value = "b")}>B に変更</button>
      <button onClick={() => (fruit.value = "みかん")}>みかんに変更</button>
      <button onClick={() => (fruit.value = null)}>未選択に変更</button>
      <button onClick={() => (disabled.value = !disabled.value)}>無効を切り替え</button>
      <button onClick={() => (open.value = true)}>一覧を開く</button>
      <button onClick={() => (fruits.value = [...fruits.value, "ぶどう"])}>果物を追加</button>
    </section>
  );
}

const people = [
  { label: "佐藤", value: "sato" },
  { label: "鈴木", value: "suzuki" },
];

/** 候補の一覧。collection を読むのはここだけなので、絞り込みでは、ここだけが描き直される */
function People({
  collection,
}: {
  collection: ReadonlySignal<ReturnType<typeof createListCollection<(typeof people)[number]>>>;
}) {
  return (
    <>
      {collection.value.items.map((item) => (
        <Combobox.Item key={item.value} item={item}>
          <Combobox.ItemText>{item.label}</Combobox.ItemText>
        </Combobox.Item>
      ))}
    </>
  );
}

/** Menu と Combobox に、signal をそのまま渡す */
function DirectMenus() {
  // 検査で、この部品を描いた回数を見る
  const count = globalThis as { directMenus?: number };
  count.directMenus = (count.directMenus ?? 0) + 1;
  const open = signal(false);
  const grid = signal(false);
  const order = signal("name");
  const locked = signal(false);
  const person = signal<string[]>(["sato"]);
  const query = signal("");
  const collection = computed(() =>
    createListCollection({ items: people.filter((item) => item.label.includes(query.value)) }),
  );
  return (
    <section aria-label="Menu と Combobox に signal をそのまま渡す">
      <Menu.Root open={open} onOpenChange={(details) => (open.value = details.open)}>
        <Menu.Trigger>表示</Menu.Trigger>
        <Menu.Content>
          <Menu.CheckboxItem
            value="grid"
            checked={grid}
            onCheckedChange={(checked) => (grid.value = checked)}
            closeOnSelect={false}
          >
            <Menu.ItemText>枠線</Menu.ItemText>
          </Menu.CheckboxItem>
          <Menu.RadioItemGroup
            value={order}
            onValueChange={(details) => (order.value = details.value)}
          >
            <Menu.RadioItem value="name" closeOnSelect={false}>
              <Menu.ItemText>名前</Menu.ItemText>
            </Menu.RadioItem>
            <Menu.RadioItem value="date" closeOnSelect={false}>
              <Menu.ItemText>日付</Menu.ItemText>
            </Menu.RadioItem>
          </Menu.RadioItemGroup>
          <Menu.Item value="lock" disabled={locked}>
            <Menu.ItemText>固定</Menu.ItemText>
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
      <Combobox.Root
        collection={collection}
        value={person}
        onValueChange={(details) => (person.value = details.value)}
        onInputValueChange={(details) =>
          (query.value = details.reason === "input-change" ? details.inputValue : "")
        }
      >
        <Combobox.Control>
          <Combobox.Input aria-label="氏名" />
          <Combobox.Trigger />
        </Combobox.Control>
        <Combobox.Content>
          <Combobox.Empty />
          <People collection={collection} />
        </Combobox.Content>
      </Combobox.Root>
      <output data-testid="menus">
        {computed(() => `${grid.value} ${order.value} ${person.value.join()}`)}
      </output>
      <button onClick={() => (open.value = true)}>メニューを開く</button>
      <button onClick={() => (person.value = ["suzuki"])}>鈴木に変更</button>
      <button
        onClick={() => {
          grid.value = true;
          order.value = "date";
          locked.value = true;
        }}
      >
        まとめて変更
      </button>
    </section>
  );
}

export default function Island({ name }: { name: string }) {
  const open = signal(false);
  const title = signal(name);
  const error = signal<string | null>(null);
  const busy = signal(false);
  const saved = signal("");
  const tab = signal("list");
  const page = signal(1);
  const tags = signal(["下書き", "承認待ち"]);
  const cities = signal(["東京", "大阪"]);
  const city = signal<string | null>(null);
  const role = signal<"閲覧" | "編集">("閲覧");

  const submit = async (event: Event) => {
    event.preventDefault();
    error.value = title.value ? null : "題名を入力してください";
    if (error.value) return;
    busy.value = true;
    await new Promise((resolve) => setTimeout(resolve, 400));
    busy.value = false;
    saved.value = title.value;
    open.value = false;
  };

  return (
    <div>
      <Button emphasis="outline" onClick={() => (open.value = true)}>
        編集
      </Button>
      <Dialog.Root open={open.value} onOpenChange={(details) => (open.value = details.open)}>
        <Dialog.Content>
          <Dialog.Title>題名の編集</Dialog.Title>
          <form onSubmit={submit}>
            <Field.Root invalid={error.value !== null}>
              <Field.Label>題名</Field.Label>
              <Field.Input
                name="title"
                value={title.value}
                onInput={(event) => (title.value = (event.currentTarget as HTMLInputElement).value)}
              />
              <Field.HelperText>一覧に表示する名前</Field.HelperText>
              <Field.ErrorText>{error.value}</Field.ErrorText>
            </Field.Root>
            <Select
              aria-label="権限"
              items={["閲覧", "編集"]}
              value={role.value}
              onValueChange={(details) => (role.value = details.value)}
            />
            <Dialog.Footer>
              <Dialog.CloseTrigger asChild>
                <Button emphasis="ghost">キャンセル</Button>
              </Dialog.CloseTrigger>
              <Button type="submit" loading={busy.value}>
                保存
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Root>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button>説明を表示</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>説明</Dialog.Title>
        </Dialog.Content>
      </Dialog.Root>
      <output data-testid="saved">{saved.value}</output>
      <Tabs.Root value={tab.value} onValueChange={(details) => (tab.value = details.value)}>
        <Tabs.List aria-label="表示">
          <Tabs.Trigger value="list">一覧</Tabs.Trigger>
          <Tabs.Trigger value="progress">進み具合</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="list">
          <Tag.Group aria-label="条件">
            {tags.value.map((tag) => (
              <Tag.Root key={tag}>
                {tag}
                <Tag.Remove
                  aria-label={`${tag}を外す`}
                  onClick={() => (tags.value = tags.value.filter((other) => other !== tag))}
                />
              </Tag.Root>
            ))}
          </Tag.Group>
          <Pagination.Root
            count={50}
            page={page.value}
            onPageChange={(details) => (page.value = details.page)}
          />
        </Tabs.Content>
        <Tabs.Content value="progress">
          <Progress label="確認済み" showValue value={page.value} max={5} />
        </Tabs.Content>
      </Tabs.Root>
      <Select
        aria-label="拠点"
        items={cities.value}
        value={city.value}
        placeholder="未選択"
        clearable
        onValueChange={(details) => {
          city.value = details.value;
          if (details.value === "大阪") cities.value = [...cities.value, "神戸"];
        }}
      />
      <output data-testid="city">{city.value}</output>
      <Direct />
      <DirectMenus />
    </div>
  );
}
