// 短い書き方と、組み立てる書き方の比較。Alert・Progress・Steps は、それぞれのコンポーネントで確認する
import { toHtml } from "#server";
import { expect, test } from "vitest";
import { Checkbox } from "#ui/checkbox";
import { Combobox, useComboboxCollection } from "#ui/combobox";
import { Field } from "#ui/field";
import { FileUpload } from "#ui/file-upload";
import { RadioGroup } from "#ui/radio-group";
import { createListCollection, Select } from "#ui/select";
import { Switch } from "#ui/switch";

const style = { width: 200 };
const items = [
  { label: "管理者", value: "admin", description: "すべて変更できます。" },
  { label: "編集者", value: "editor" },
  { label: "閲覧者", value: "viewer", disabled: true },
];

const InField = ({ children, ...props }) => (
  <Field.Root {...props}>
    <Field.Label>権限</Field.Label>
    {children}
    <Field.HelperText>補足</Field.HelperText>
    <Field.ErrorText>エラー</Field.ErrorText>
  </Field.Root>
);
const RadioParts = ({ label, ...props }) => (
  <RadioGroup.Root {...props}>
    {label && <RadioGroup.Label>{label}</RadioGroup.Label>}
    {items.map(({ label, value, description, disabled }) => (
      <RadioGroup.Item key={value} value={value} disabled={disabled}>
        <RadioGroup.ItemControl />
        <RadioGroup.ItemText>{label}</RadioGroup.ItemText>
        {description && <RadioGroup.ItemDescription>{description}</RadioGroup.ItemDescription>}
      </RadioGroup.Item>
    ))}
  </RadioGroup.Root>
);
const collection = createListCollection({ items });
const SelectParts = ({ label, placeholder, clearable, ...props }) => (
  <Select.Root collection={collection} {...props}>
    <Select.Control>
      <Select.Trigger aria-label={label}>
        <Select.ValueText placeholder={placeholder} />
        <Select.Indicator />
      </Select.Trigger>
      {clearable && <Select.ClearTrigger />}
    </Select.Control>
    <Select.Content>
      {items.map((item) => (
        <Select.Item key={item.value} item={item}>
          <Select.ItemText>{item.label}</Select.ItemText>
          <Select.ItemIndicator />
        </Select.Item>
      ))}
    </Select.Content>
    <Select.HiddenSelect />
  </Select.Root>
);
function ComboboxParts({ placeholder, ...props }) {
  const list = useComboboxCollection({ items });
  return (
    <Combobox.Root {...list} {...props}>
      <Combobox.Control>
        <Combobox.Input placeholder={placeholder} />
        <Combobox.ClearTrigger />
        <Combobox.Trigger />
      </Combobox.Control>
      <Combobox.Content>
        {list.collection.items.map((item) => (
          <Combobox.Item key={item.value} item={item}>
            <Combobox.ItemText>{item.label}</Combobox.ItemText>
            <Combobox.ItemIndicator />
          </Combobox.Item>
        ))}
        <Combobox.Empty />
      </Combobox.Content>
    </Combobox.Root>
  );
}

const upload = { "aria-label": "添付", accept: "image/*", maxFiles: 3, style };
const pairs = {
  Checkbox: {
    short: (
      <Checkbox defaultChecked style={style} description="補足">
        通知
      </Checkbox>
    ),
    parts: (
      <Checkbox.Root style={style}>
        <Checkbox.Control defaultChecked />
        <Checkbox.Label>通知</Checkbox.Label>
        <Checkbox.Description>補足</Checkbox.Description>
      </Checkbox.Root>
    ),
  },
  "Checkbox（ラベルなし）": {
    short: <Checkbox aria-label="行" />,
    parts: (
      <Checkbox.Root>
        <Checkbox.Control aria-label="行" />
      </Checkbox.Root>
    ),
  },
  Switch: {
    short: (
      <Switch disabled description="補足">
        非公開
      </Switch>
    ),
    parts: (
      <Switch.Root>
        <Switch.Control disabled />
        <Switch.Label>非公開</Switch.Label>
        <Switch.Description>補足</Switch.Description>
      </Switch.Root>
    ),
  },
  FileUpload: {
    short: <FileUpload {...upload} />,
    parts: (
      <FileUpload.Root {...upload}>
        <FileUpload.Dropzone>
          <span data-scope="file-upload" data-part="dropzone-text">
            ここにファイルをドロップ
          </span>
          <FileUpload.Trigger />
        </FileUpload.Dropzone>
        <FileUpload.FileList />
      </FileUpload.Root>
    ),
  },
  RadioGroup: {
    short: <RadioGroup label="権限" items={items} defaultValue="editor" />,
    parts: <RadioParts label="権限" defaultValue="editor" />,
  },
  "RadioGroup（Field）": {
    short: (
      <InField required invalid>
        <RadioGroup items={items} />
      </InField>
    ),
    parts: (
      <InField required invalid>
        <RadioParts />
      </InField>
    ),
  },
  Select: {
    short: <Select aria-label="権限" items={items} defaultValue="editor" size="sm" clearable />,
    parts: <SelectParts label="権限" defaultValue={["editor"]} size="sm" clearable />,
  },
  "Select（Field）": {
    short: (
      <InField required invalid>
        <Select items={items} placeholder="未選択" />
      </InField>
    ),
    parts: (
      <InField required invalid>
        <SelectParts placeholder="未選択" />
      </InField>
    ),
  },
  "Select（Field、無効）": {
    short: (
      <InField disabled>
        <Select items={items} defaultValue="admin" />
      </InField>
    ),
    parts: (
      <InField disabled>
        <SelectParts defaultValue={["admin"]} />
      </InField>
    ),
  },
  "Combobox（Field）": {
    short: (
      <InField required invalid>
        <Combobox items={items} defaultValue="editor" placeholder="検索" clearable />
      </InField>
    ),
    parts: (
      <InField required invalid>
        <ComboboxParts defaultValue={["editor"]} placeholder="検索" />
      </InField>
    ),
  },
};

/** id は、コンポーネントの構成によって変わるので、現れた順の番号に置き換える */
const html = (element) => {
  const ids = new Map();
  return toHtml(() => element).replace(/_R_\w*?_|:r\w+:/g, (id) => {
    if (!ids.has(id)) ids.set(id, `#${ids.size}`);
    return ids.get(id);
  });
};

test.each(Object.keys(pairs))("%s は、短い書き方でも同じ HTML になる", (name) => {
  const { short, parts } = pairs[name];
  expect(html(short)).toContain("data-scope");
  expect(html(short)).toBe(html(parts));
});
