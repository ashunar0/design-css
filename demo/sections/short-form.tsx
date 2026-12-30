import { useState, type ReactNode } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Combobox,
  createListCollection,
  Field,
  FileUpload,
  Progress,
  RadioGroup,
  Select,
  Steps,
  Switch,
  useComboboxCollection,
} from "@design-css/react";
import { Item } from "../item";

const roles = [
  { label: "管理者", value: "admin" },
  { label: "編集者", value: "editor" },
  { label: "退会済み", value: "left", disabled: true },
] as const;
const policies = [
  { label: "自由に参加", value: "open" },
  { label: "承認制", value: "approval", description: "管理者が承認すると参加できます。" },
  { label: "招待制", value: "invite", disabled: true },
] as const;

/** 左に短い書き方、右に組み立てる書き方を置く。check:short で、2 つの HTML が同じことを確かめる */
function Pair({ name, short, parts }: { name: string; short: ReactNode; parts: ReactNode }) {
  return (
    <Item title={name}>
      <div className="fields" data-pair={name}>
        <div>{short}</div>
        <div>{parts}</div>
      </div>
    </Item>
  );
}

function SelectParts({
  clearable,
  label,
  placeholder,
  collection = createListCollection<{ label: string; value: string }>({ items: [...roles] }),
  ...props
}: Omit<Parameters<typeof Select.Root>[0], "collection" | "children"> & {
  clearable?: boolean;
  label?: string;
  placeholder?: string;
  collection?: ReturnType<typeof createListCollection<{ label: string; value: string }>>;
}) {
  return (
    <Select.Root {...props} collection={collection}>
      <Select.Control>
        <Select.Trigger aria-label={label}>
          <Select.ValueText placeholder={placeholder} />
          <Select.Indicator />
        </Select.Trigger>
        {clearable && <Select.ClearTrigger />}
      </Select.Control>
      <Select.Content>
        {collection.items.map((item) => (
          <Select.Item key={item.value} item={item}>
            <Select.ItemText>{item.label}</Select.ItemText>
            <Select.ItemIndicator />
          </Select.Item>
        ))}
      </Select.Content>
      <Select.HiddenSelect />
    </Select.Root>
  );
}

const people = [
  { label: "佐藤", value: "sato", kana: "さとう" },
  { label: "鈴木", value: "suzuki", kana: "すずき" },
];

function ComboboxParts() {
  const list = useComboboxCollection({ items: people, keywords: (item) => item.kana });
  return (
    <Combobox.Root {...list} defaultValue={["sato"]}>
      <Combobox.Control>
        <Combobox.Input placeholder="氏名を検索" />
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

function RadioParts({
  label,
  ...props
}: Parameters<typeof RadioGroup.Root>[0] & { label?: string }) {
  return (
    <RadioGroup.Root {...props}>
      {label && <RadioGroup.Label>{label}</RadioGroup.Label>}
      {policies.map((item) => (
        <RadioGroup.Item key={item.value} value={item.value} disabled={"disabled" in item}>
          <RadioGroup.ItemControl />
          <RadioGroup.ItemText>{item.label}</RadioGroup.ItemText>
          {"description" in item && (
            <RadioGroup.ItemDescription>{item.description}</RadioGroup.ItemDescription>
          )}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

function InField({ children }: { children: ReactNode }) {
  return (
    <Field.Root required invalid>
      <Field.Label>短い書き方の欄</Field.Label>
      {children}
      <Field.HelperText>あとで変更できます。</Field.HelperText>
      <Field.ErrorText>選択してください。</Field.ErrorText>
    </Field.Root>
  );
}

function Pairs() {
  return (
    <>
      <Pair
        name="Alert"
        short={
          <Alert tone="danger" role="alert">
            保存に失敗しました。
          </Alert>
        }
        parts={
          <Alert.Root tone="danger" role="alert">
            <Alert.Icon />
            <Alert.Description>保存に失敗しました。</Alert.Description>
          </Alert.Root>
        }
      />
      <Pair
        name="Alert（見出しとボタン、アイコンなし）"
        short={
          <Alert
            tone="warning"
            title="期限切れ"
            icon={false}
            actions={<Button size="sm">確認</Button>}
          >
            3 件あります。
          </Alert>
        }
        parts={
          <Alert.Root tone="warning">
            <Alert.Title>期限切れ</Alert.Title>
            <Alert.Description>3 件あります。</Alert.Description>
            <Alert.Actions>
              <Button size="sm">確認</Button>
            </Alert.Actions>
          </Alert.Root>
        }
      />
      <Pair
        name="Checkbox"
        short={
          <Checkbox defaultChecked className="short" description="あとで変更できます。">
            通知を受け取る
          </Checkbox>
        }
        parts={
          <Checkbox.Root className="short">
            <Checkbox.Control defaultChecked />
            <Checkbox.Label>通知を受け取る</Checkbox.Label>
            <Checkbox.Description>あとで変更できます。</Checkbox.Description>
          </Checkbox.Root>
        }
      />
      <Pair
        name="Checkbox（ラベルなし）"
        short={<Checkbox aria-label="短い書き方の行" indeterminate />}
        parts={
          <Checkbox.Root>
            <Checkbox.Control aria-label="短い書き方の行" indeterminate />
          </Checkbox.Root>
        }
      />
      <Pair
        name="Switch"
        short={
          <Switch disabled description="フォロワーだけに表示されます。">
            投稿を非公開にする
          </Switch>
        }
        parts={
          <Switch.Root>
            <Switch.Control disabled />
            <Switch.Label>投稿を非公開にする</Switch.Label>
            <Switch.Description>フォロワーだけに表示されます。</Switch.Description>
          </Switch.Root>
        }
      />
      <Pair
        name="FileUpload"
        short={
          <FileUpload
            aria-label="短い書き方の添付"
            accept="image/*"
            maxFiles={3}
            className="short"
          />
        }
        parts={
          <FileUpload.Root
            aria-label="短い書き方の添付"
            accept="image/*"
            maxFiles={3}
            className="short"
          >
            <FileUpload.Dropzone>
              <span data-scope="file-upload" data-part="dropzone-text">
                ここにファイルをドロップ
              </span>
              <FileUpload.Trigger />
            </FileUpload.Dropzone>
            <FileUpload.FileList />
          </FileUpload.Root>
        }
      />
      <Pair
        name="Progress"
        short={
          <Progress label="短い書き方の進み具合" showValue value={2} max={3} className="short" />
        }
        parts={
          <Progress.Root value={2} max={3} className="short">
            <Progress.Label>短い書き方の進み具合</Progress.Label>
            <Progress.ValueText />
            <Progress.Track>
              <Progress.Range />
            </Progress.Track>
          </Progress.Root>
        }
      />
      <Pair
        name="Progress（aria-label）"
        short={<Progress aria-label="短い書き方の処理" value={null} />}
        parts={
          <Progress.Root value={null}>
            <Progress.Track aria-label="短い書き方の処理">
              <Progress.Range />
            </Progress.Track>
          </Progress.Root>
        }
      />
      <Pair
        name="Steps"
        short={
          <Steps steps={["入力", "確認"]} step={1}>
            <Steps.Content index={1}>確認の中身</Steps.Content>
          </Steps>
        }
        parts={
          <Steps.Root step={1}>
            <Steps.List>
              {["入力", "確認"].map((name, index) => (
                <Steps.Item key={name} index={index}>
                  <Steps.Trigger>
                    <Steps.Indicator>{index + 1}</Steps.Indicator>
                    <span>{name}</span>
                  </Steps.Trigger>
                </Steps.Item>
              ))}
            </Steps.List>
            <Steps.Content index={1}>確認の中身</Steps.Content>
          </Steps.Root>
        }
      />
      <Pair
        name="RadioGroup"
        short={<RadioGroup label="参加の条件" items={policies} defaultValue="open" />}
        parts={<RadioParts label="参加の条件" defaultValue="open" />}
      />
      <Pair
        name="RadioGroup（Field）"
        short={
          <InField>
            <RadioGroup items={policies} />
          </InField>
        }
        parts={
          <InField>
            <RadioParts />
          </InField>
        }
      />
      <Pair
        name="Select"
        short={
          <Select
            aria-label="短い書き方の権限"
            items={roles}
            defaultValue="editor"
            size="sm"
            clearable
          />
        }
        parts={
          <SelectParts label="短い書き方の権限" defaultValue={["editor"]} size="sm" clearable />
        }
      />
      <Pair
        name="Select（Field）"
        short={
          <InField>
            <Select items={roles} placeholder="選択してください" />
          </InField>
        }
        parts={
          <InField>
            <SelectParts placeholder="選択してください" />
          </InField>
        }
      />
      <Pair
        name="Select（Field、無効）"
        short={
          <Field.Root disabled>
            <Field.Label>短い書き方の無効な欄</Field.Label>
            <Select items={roles} defaultValue="admin" />
          </Field.Root>
        }
        parts={
          <Field.Root disabled>
            <Field.Label>短い書き方の無効な欄</Field.Label>
            <SelectParts defaultValue={["admin"]} />
          </Field.Root>
        }
      />
      <Pair
        name="Combobox（Field）"
        short={
          <InField>
            <Combobox
              items={people}
              keywords={(item) => item.kana}
              defaultValue="sato"
              placeholder="氏名を検索"
              clearable
            />
          </InField>
        }
        parts={
          <InField>
            <ComboboxParts />
          </InField>
        }
      />
    </>
  );
}

/** 投票の期間を選択する画面での使い方。数字を文字列にして渡す */
function NumberSelect({
  values,
  value,
  onChange,
}: {
  values: readonly number[];
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <Select
      size="sm"
      items={values.map(String)}
      value={String(value)}
      onValueChange={({ value }) => onChange(Number(value))}
    />
  );
}

/** 390px の画面の Dialog の中に、3 つ並べたときの幅 */
function NarrowSelects() {
  const minutes = Array.from({ length: 60 }, (_, i) => i);
  return (
    <div
      style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", width: 230 }}
      data-testid="narrow"
    >
      {["日数", "時間数", "分数"].map((label) => (
        <Field.Root key={label}>
          <Field.Label>{label}</Field.Label>
          <NumberSelect values={minutes} value={28} onChange={() => {}} />
        </Field.Root>
      ))}
    </div>
  );
}

function ShortForm() {
  const [role, setRole] = useState<(typeof roles)[number]["value"] | null>(null);
  const [days, setDays] = useState(1);
  const [sent, setSent] = useState("");
  return (
    <form
      style={{ display: "grid", gap: "1rem" }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(
          new URLSearchParams([...new FormData(event.currentTarget)] as [
            string,
            string,
          ][]).toString(),
        );
      }}
      onReset={() => setRole(null)}
    >
      <Field.Root>
        <Field.Label>値を持つ権限</Field.Label>
        <Select
          name="role"
          items={roles}
          value={role}
          onValueChange={({ value }) => setRole(value)}
          placeholder="未選択"
          clearable
        />
      </Field.Root>
      <Field.Root>
        <Field.Label>値を任せる権限</Field.Label>
        <Select name="own" items={roles} defaultValue="editor" />
      </Field.Root>
      <Field.Root>
        <Field.Label>短い書き方の日数</Field.Label>
        <NumberSelect values={[0, 1, 2]} value={days} onChange={setDays} />
      </Field.Root>
      <RadioGroup label="送信する参加方法" name="policy" items={policies} defaultValue="open" />
      <Checkbox name="agree">送信する同意</Checkbox>
      <Switch name="private">送信する非公開</Switch>
      <div className="row">
        <Button type="submit">短い書き方の送信</Button>
        <Button type="reset" emphasis="outline">
          短い書き方のリセット
        </Button>
      </div>
      <output data-testid="short-sent">{sent}</output>
      <output data-testid="short-values">{JSON.stringify([role, days])}</output>
    </form>
  );
}

export function ShortFormSection() {
  return (
    <section id="short-form">
      <h2>短い書き方</h2>
      <Pairs />
      <Item title="狭い枠に 3 つ並べた場合">
        <NarrowSelects />
      </Item>
      <Item title="フォーム">
        <ShortForm />
      </Item>
    </section>
  );
}
