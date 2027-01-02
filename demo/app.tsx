import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  Field,
  Icon,
  IconButton,
  Input,
  Menu,
  NumberInput,
  Select,
  Tabs,
  Textarea,
  createListCollection,
  type AlertEmphasis,
  type AlertTone,
  type ButtonEmphasis,
  type ButtonSize,
  type ButtonTone,
  type InputSize,
  type TabsEmphasis,
} from "@design-css/react";
import { PaginationSection } from "./sections/pagination";
import { PopoverSection } from "./sections/popover";
import { ProgressSection } from "./sections/progress";
import { StepsSection } from "./sections/steps";
import { TableSection } from "./sections/table";
import { TagSection } from "./sections/tag";
import { ToastSection } from "./sections/toast";
import { TooltipSection } from "./sections/tooltip";
import {
  applyDesign,
  designs,
  pages,
  themes,
  writeUrl,
  type DesignName,
  type PageName,
  type ThemeName,
} from "./design";
import { InvoicesPage } from "./invoices";
import { ActionsSection } from "./sections/actions";
import { AppShellSection } from "./sections/app-shell";
import { FormResetSection } from "./sections/form-reset";
import { ShortFormSection } from "./sections/short-form";
import { AvatarSection } from "./sections/avatar";
import { CardSection } from "./sections/card";
import { HeadingSection } from "./sections/heading";
import { SkeletonSection } from "./sections/skeleton";
import { SeparatorSection } from "./sections/separator";
import { KbdSection } from "./sections/kbd";
import { EmptySection } from "./sections/empty";
import { ClipboardSection } from "./sections/clipboard";
import { CollapsibleSection } from "./sections/collapsible";
import { AccordionSection } from "./sections/accordion";
import { SegmentGroupSection } from "./sections/segment-group";
import { ToggleSection } from "./sections/toggle";
import { ToggleGroupSection } from "./sections/toggle-group";
import { FieldsetSection } from "./sections/fieldset";
import { AffixSection } from "./sections/affix";
import { TimeInputSection } from "./sections/time-input";
import { SliderSection } from "./sections/slider";
import { TagsInputSection } from "./sections/tags-input";
import { PinInputSection } from "./sections/pin-input";
import { ContextMenuSection } from "./sections/context-menu";
import { HoverCardSection } from "./sections/hover-card";
import { CommandSection } from "./sections/command";
import { SplitterSection } from "./sections/splitter";
import { TreeViewSection } from "./sections/tree-view";
import { IconButtonSection } from "./sections/icon-button";
import { LinkSection } from "./sections/link";
import { PasswordInputSection } from "./sections/password-input";
import { BadgeSection } from "./sections/badge";
import { BreadcrumbsSection } from "./sections/breadcrumbs";
import { DescriptionListSection } from "./sections/description-list";
import { TimelineSection } from "./sections/timeline";
import { ComboboxSection } from "./sections/combobox";
import { DatePickerSection } from "./sections/date-picker";
import { NumberInputSection } from "./sections/number-input";
import { DialogFormSection } from "./sections/dialog-form";
import { DrawerSection } from "./sections/drawer";
import { FileUploadSection } from "./sections/file-upload";
import { FocusInvalidSection } from "./sections/focus-invalid";
import { RadioGroupSection } from "./sections/radio-group";
import { SwitchSection } from "./sections/switch";

const tones: ButtonTone[] = ["neutral", "primary", "success", "danger", "warning", "info"];
const emphases: ButtonEmphasis[] = ["solid", "subtle", "outline", "surface", "ghost", "plain"];
const sizes: ButtonSize[] = ["xs", "sm", "md", "lg", "xl"];

// Lucide の Plus / Settings2
const stroke = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const PlusIcon = () => (
  <Icon>
    <svg {...stroke}>
      <path d="M5 12h14M12 5v14" />
    </svg>
  </Icon>
);
const SettingsIcon = () => (
  <Icon>
    <svg {...stroke}>
      <path d="M20 7h-9M14 17H5" />
      <circle cx="17" cy="17" r="3" />
      <circle cx="7" cy="7" r="3" />
    </svg>
  </Icon>
);

const SearchIcon = () => (
  <Icon>
    <svg {...stroke}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  </Icon>
);

function Item({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="item">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

function Switcher<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [T, string][];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="switcher" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map(([name, text]) => (
        <Button
          key={name}
          size="sm"
          emphasis={name === value ? "solid" : "outline"}
          aria-pressed={name === value}
          onClick={() => onChange(name)}
        >
          {text}
        </Button>
      ))}
    </div>
  );
}

/** 押すと 2 秒間、処理中になる */
function SaveButton() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 2000);
    return () => clearTimeout(timer);
  }, [loading]);
  return (
    <div className="row">
      <Button emphasis="outline">キャンセル</Button>
      <Button loading={loading} onClick={() => setLoading(true)}>
        送信（2 秒）
      </Button>
    </div>
  );
}

function ButtonSection() {
  return (
    <section>
      <h2>Button</h2>
      {emphases.map((emphasis) => (
        <Item key={emphasis} title={`emphasis="${emphasis}"`}>
          <div className="row">
            <Button emphasis={emphasis}>指定なし</Button>
            {tones.map((tone) => (
              <Button key={tone} emphasis={emphasis} tone={tone}>
                {tone}
              </Button>
            ))}
          </div>
        </Item>
      ))}
      <Item title="size">
        <div className="row">
          {sizes.map((size) => (
            <Button key={size} size={size}>
              <PlusIcon />
              {size}
            </Button>
          ))}
        </div>
      </Item>
      <Item title="icon">
        <div className="row">
          {sizes.map((size) => (
            <IconButton key={size} size={size} label={`設定（${size}）`}>
              <SettingsIcon />
            </IconButton>
          ))}
          {(["solid", "subtle", "outline", "surface"] as const).map((emphasis) => (
            <IconButton key={emphasis} emphasis={emphasis} label={`設定（${emphasis}）`}>
              <SettingsIcon />
            </IconButton>
          ))}
        </div>
      </Item>
      <Item title="disabled">
        <div className="row">
          {emphases.map((emphasis) => (
            <Button key={emphasis} emphasis={emphasis} disabled>
              {emphasis}
            </Button>
          ))}
          <IconButton disabled label="設定（無効）">
            <SettingsIcon />
          </IconButton>
        </div>
      </Item>
      <Item title="loading">
        <div className="row">
          {emphases.map((emphasis) => (
            <Button key={emphasis} emphasis={emphasis} loading>
              {emphasis}
            </Button>
          ))}
          <IconButton loading label="設定（処理中）">
            <SettingsIcon />
          </IconButton>
        </div>
      </Item>
      <Item title="loading（切り替え）">
        <div className="pairs">
          <div className="stack">
            <Button>保存</Button>
            <Button loading>保存</Button>
          </div>
          <div className="stack">
            <Button emphasis="outline" size="lg">
              <PlusIcon />
              取引先を追加
            </Button>
            <Button emphasis="outline" size="lg" loading>
              <PlusIcon />
              取引先を追加
            </Button>
          </div>
          <div className="stack">
            <IconButton emphasis="outline" label="設定">
              <SettingsIcon />
            </IconButton>
            <IconButton emphasis="outline" loading label="設定（切り替え後）">
              <SettingsIcon />
            </IconButton>
          </div>
          <SaveButton />
        </div>
      </Item>
      <Item title="asChild（リンク）">
        <div className="row">
          <Button asChild emphasis="outline">
            <a href="#checkbox">Checkbox へ移動</a>
          </Button>
          <Button asChild emphasis="outline" disabled>
            <a href="#checkbox">無効</a>
          </Button>
        </div>
      </Item>
    </section>
  );
}

function Check({
  label,
  description,
  ...props
}: { label: string; description?: string } & Parameters<typeof Checkbox.Control>[0]) {
  return (
    <Checkbox.Root>
      <Checkbox.Control {...props} />
      <Checkbox.Label>{label}</Checkbox.Label>
      {description && <Checkbox.Description>{description}</Checkbox.Description>}
    </Checkbox.Root>
  );
}

const members = ["佐藤", "鈴木", "高橋"];

function SelectAll() {
  const [selected, setSelected] = useState<string[]>(["佐藤"]);
  return (
    <Checkbox.Group aria-label="通知の送信先">
      <Check
        label="すべて選択"
        checked={selected.length === members.length}
        indeterminate={selected.length > 0 && selected.length < members.length}
        onChange={(event) => setSelected(event.currentTarget.checked ? members : [])}
      />
      {members.map((name) => (
        <Check
          key={name}
          label={name}
          checked={selected.includes(name)}
          onChange={(event) =>
            setSelected(
              event.currentTarget.checked
                ? [...selected, name]
                : selected.filter((other) => other !== name),
            )
          }
        />
      ))}
    </Checkbox.Group>
  );
}

function CheckboxSection() {
  return (
    <section id="checkbox">
      <h2>Checkbox</h2>
      <Item title="標準">
        <div className="checks">
          <Check label="未選択" />
          <Check label="選択中" defaultChecked />
          <Check label="一部選択" indeterminate />
        </div>
      </Item>
      <Item title="disabled">
        <div className="checks">
          <Check label="未選択" disabled />
          <Check label="選択中" disabled defaultChecked />
          <Check label="一部選択" disabled indeterminate />
        </div>
      </Item>
      <Item title="invalid">
        <div className="checks">
          <Check label="未選択" invalid />
          <Check label="選択中" invalid defaultChecked />
          <Check label="一部選択" invalid indeterminate />
        </div>
      </Item>
      <Item title="readOnly">
        <div className="checks">
          <Check label="未選択" readOnly />
          <Check label="選択中" readOnly defaultChecked />
        </div>
      </Item>
      <Item title="長いラベル">
        <Check label="利用規約とプライバシーポリシーの内容を確認し、登録したメールアドレスにお知らせが届くことに同意します。配信はいつでも設定画面から停止できます。" />
      </Item>
      <Item title="Description">
        <div className="stack">
          <Check
            label="承認の依頼"
            description="申請が届いたときにメールで通知します。"
            defaultChecked
          />
          <Check
            label="月次レポートを自動で送信し、送信の結果を管理者全員に通知する。送信先は設定画面で変更できます。"
            description="毎月 1 日の午前 9 時に送信します。1 日が休日の場合も、日付は変わりません。レポートには前月分の集計が含まれます。"
          />
          <Check label="コメント" description="管理者のみ変更できます。" disabled />
        </div>
      </Item>
      <Item title="ラベルなし">
        <div className="checks">
          <Checkbox.Root>
            <Checkbox.Control aria-label="1 行目を選択" />
          </Checkbox.Root>
          <Checkbox.Root>
            <Checkbox.Control aria-label="2 行目を選択" defaultChecked />
          </Checkbox.Root>
        </div>
      </Item>
      <Item title="group">
        <SelectAll />
      </Item>
    </section>
  );
}

const inputSizes = ["xs", "sm", "md", "lg"] as const;

function InputSection() {
  return (
    <section>
      <h2>Input・Textarea</h2>
      <Item title="標準">
        <div className="fields">
          <Input aria-label="取引先名" defaultValue="株式会社サンプル商事" />
          <Input aria-label="取引先名（未入力）" placeholder="例: 株式会社サンプル" />
        </div>
      </Item>
      <Item title="size">
        <div className="fields">
          {inputSizes.map((size) => (
            <Input
              key={size}
              size={size}
              aria-label={`部署（${size}）`}
              defaultValue={`営業部 ${size}`}
            />
          ))}
        </div>
      </Item>
      <Item title="icon">
        <div className="fields">
          {inputSizes.map((size) => (
            <Input
              key={size}
              size={size}
              icon={<SearchIcon />}
              aria-label={`検索（${size}）`}
              placeholder="取引先名で検索"
            />
          ))}
        </div>
      </Item>
      <Item title="disabled">
        <div className="fields">
          <Input disabled aria-label="契約番号（無効）" defaultValue="C-20481" />
          <Input disabled aria-label="契約番号（無効・未入力）" placeholder="自動で採番" />
          <Input disabled icon={<SearchIcon />} aria-label="検索（無効）" defaultValue="サンプル" />
        </div>
      </Item>
      <Item title="readOnly">
        <div className="fields">
          <Input readOnly aria-label="契約番号（読み取り専用）" defaultValue="C-20481" />
        </div>
      </Item>
      <Item title="invalid">
        <div className="fields">
          <Input invalid aria-label="メールアドレス" defaultValue="tanaka@" />
          <Input invalid disabled aria-label="メールアドレス（無効）" defaultValue="tanaka@" />
        </div>
      </Item>
      <Item title="Textarea">
        <div className="fields">
          <Textarea
            aria-label="備考"
            defaultValue={"4 月分から請求先が変わります。\n請求書は郵送で送付してください。"}
          />
          <Textarea aria-label="備考（未入力）" placeholder="社内向けのメモ" />
          <Textarea disabled aria-label="備考（無効）" defaultValue="変更できません。" />
          <Textarea
            invalid
            aria-label="備考（エラー）"
            defaultValue="文字数が上限を超えています。"
          />
        </div>
      </Item>
      <Item title="flushed">
        <div className="fields">
          {inputSizes.map((size) => (
            <Input
              key={size}
              flushed
              size={size}
              aria-label={`下線の部署（${size}）`}
              defaultValue={`営業部 ${size}`}
            />
          ))}
          <Input flushed aria-label="下線の取引先名（未入力）" placeholder="例: 株式会社サンプル" />
          <Input
            flushed
            icon={<SearchIcon />}
            aria-label="下線の検索"
            placeholder="取引先名で検索"
          />
          <Input flushed disabled aria-label="下線の契約番号（無効）" defaultValue="C-20481" />
          <Input
            flushed
            readOnly
            aria-label="下線の契約番号（読み取り専用）"
            defaultValue="C-20481"
          />
          <Input flushed invalid aria-label="下線のメールアドレス" defaultValue="tanaka@" />
          <Field.Root invalid>
            <Field.Label>下線の氏名</Field.Label>
            <Field.Input flushed />
            <Field.ErrorText>氏名を入力してください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
    </section>
  );
}

function FieldSection() {
  return (
    <section>
      <h2>Field</h2>
      <Item title="標準">
        <div className="fields">
          <Field.Root required>
            <Field.Label>
              取引先名
              <Field.RequiredIndicator />
            </Field.Label>
            <Field.Input defaultValue="株式会社サンプル商事" />
            <Field.HelperText>請求書の宛名に使用します。</Field.HelperText>
          </Field.Root>
          <Field.Root>
            <Field.Label optional>部署名</Field.Label>
            <Field.Input />
          </Field.Root>
          <Field.Root>
            <Field.Label>備考</Field.Label>
            <Field.Textarea />
            <Field.HelperText>取引先には表示されません。</Field.HelperText>
          </Field.Root>
        </div>
      </Item>
      <Item title="invalid">
        <div className="fields">
          <Field.Root required invalid>
            <Field.Label>
              請求金額
              <Field.RequiredIndicator />
            </Field.Label>
            <NumberInput unit="円" min={1} defaultValue="0" />
            <Field.HelperText>税込みの金額</Field.HelperText>
            <Field.ErrorText>1 円以上の金額を入力してください。</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid>
            <Field.Label>却下の理由</Field.Label>
            <Field.Textarea />
            <Field.ErrorText>却下の理由を入力してください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
      <Item title="disabled・readOnly">
        <div className="fields">
          <Field.Root disabled>
            <Field.Label>契約番号</Field.Label>
            <Field.Input defaultValue="C-20481" />
            <Field.HelperText>契約の確定後に採番されます。</Field.HelperText>
          </Field.Root>
          <Field.Root readOnly>
            <Field.Label>登録者</Field.Label>
            <Field.Input defaultValue="佐藤" />
          </Field.Root>
        </div>
      </Item>
      <Item title="長いラベル">
        <div className="fields">
          <Field.Root required>
            <Field.Label>
              請求書の送付先と異なる場合の、納品書の送付先の担当者名
              <Field.RequiredIndicator />
            </Field.Label>
            <Field.Input />
          </Field.Root>
        </div>
      </Item>
      <Item title="Checkbox">
        <div className="fields">
          <Field.Root required invalid>
            <Check label="利用規約に同意する" description="登録後も設定画面で確認できます。" />
            <Field.ErrorText>利用規約への同意が必要です。</Field.ErrorText>
          </Field.Root>
          <Field.Root>
            <Field.Label>通知の送信先</Field.Label>
            <Checkbox.Group>
              <Check label="佐藤" defaultChecked />
              <Check label="鈴木" />
            </Checkbox.Group>
            <Field.HelperText>承認の依頼が届いたときに通知します。</Field.HelperText>
          </Field.Root>
          <Field.Root invalid>
            <Field.Label>控えの送信先</Field.Label>
            <Checkbox.Group>
              <Check label="経理部" />
              <Check label="総務部" />
            </Checkbox.Group>
            <Field.ErrorText>控えの送信先を選択してください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
    </section>
  );
}

const tabs = [
  ["summary", "概要", "契約の概要を表示します。"],
  ["invoices", "請求書", "請求書は 12 件あります。"],
  ["history", "変更履歴", "変更履歴はありません。"],
  ["contract", "契約書", ""],
] as const;

function SampleTabs({
  names = tabs,
  ...props
}: Omit<Parameters<typeof Tabs.Root>[0], "children"> & {
  names?: readonly (readonly [string, string, string])[];
}) {
  return (
    <Tabs.Root defaultValue={names[0]![0]} className="tabs" {...props}>
      <Tabs.List aria-label="取引先の情報">
        <Tabs.Indicator />
        {names.map(([value, label, text]) => (
          <Tabs.Trigger key={value} value={value} disabled={!text}>
            {label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {names.map(([value, , text]) => (
        <Tabs.Content key={value} value={value}>
          {text}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

const manyTabs = [
  "基本情報",
  "請求書",
  "見積書",
  "納品書",
  "契約書",
  "入金の履歴",
  "担当者",
  "メモ",
  "添付ファイル",
  "変更履歴",
  "通知の設定",
  "権限の設定",
].map((label) => [label, label, `${label}を表示します。`] as const);

function TabsSection() {
  return (
    <section>
      <h2>Tabs</h2>
      <Item title="指定なし（デザインの標準）">
        <SampleTabs />
      </Item>
      {(["subtle", "plain"] satisfies TabsEmphasis[]).map((emphasis) => (
        <Item key={emphasis} title={`emphasis="${emphasis}"`}>
          <SampleTabs emphasis={emphasis} />
        </Item>
      ))}
      <Item title='orientation="vertical"'>
        <div className="fields">
          <SampleTabs orientation="vertical" emphasis="subtle" />
          <SampleTabs orientation="vertical" emphasis="plain" />
        </div>
      </Item>
      <Item title="タブが多い場合">
        <div className="stretch">
          <SampleTabs names={manyTabs} emphasis="subtle" />
          <SampleTabs names={manyTabs} emphasis="plain" />
        </div>
      </Item>
    </section>
  );
}

const alertTones: [AlertTone, string, string][] = [
  ["neutral", "メンテナンスのお知らせ", "1 月 10 日の午前 2 時から 4 時まで利用できません。"],
  ["primary", "新機能を追加しました", "請求書を一括で送信できるようになりました。"],
  ["success", "請求書を送信しました", "送信の結果は変更履歴で確認できます。"],
  ["danger", "支払いを確認できませんでした", "3 日以内に確認できない場合、サービスを停止します。"],
  ["warning", "契約の終了日が近づいています", "終了日は 1 月 31 日です。"],
  ["info", "承認の依頼が 3 件あります", "期限は 1 月 15 日です。"],
];

function AlertList({ emphasis }: { emphasis?: AlertEmphasis }) {
  return (
    <div className="alerts">
      {alertTones.map(([tone, title, text]) => (
        <Alert.Root key={tone} tone={tone} emphasis={emphasis}>
          <Alert.Icon />
          <Alert.Title>{title}</Alert.Title>
          <Alert.Description>{text}</Alert.Description>
        </Alert.Root>
      ))}
    </div>
  );
}

function AlertSection() {
  return (
    <section>
      <h2>Alert</h2>
      <Item title="指定なし（デザインの標準）">
        <AlertList />
      </Item>
      {(["surface", "outline"] satisfies AlertEmphasis[]).map((emphasis) => (
        <Item key={emphasis} title={`emphasis="${emphasis}"`}>
          <AlertList emphasis={emphasis} />
        </Item>
      ))}
      <Item title="List・Actions">
        <div className="alerts">
          <Alert.Root tone="danger">
            <Alert.Icon />
            <Alert.Title>入力内容を確認してください</Alert.Title>
            <Alert.Description>
              <Alert.List>
                <li>取引先名を入力してください。</li>
                <li>請求金額は 1 円以上で入力してください。</li>
              </Alert.List>
            </Alert.Description>
          </Alert.Root>
          <Alert.Root tone="warning">
            <Alert.Icon />
            <Alert.Title>
              登録済みのクレジットカードの有効期限が切れているため、次回の支払いを処理できません
            </Alert.Title>
            <Alert.Description>支払い方法を変更してください。</Alert.Description>
            <Alert.Actions>
              <Button size="sm">支払い方法を変更</Button>
              <Button size="sm" emphasis="outline">
                詳細を表示
              </Button>
            </Alert.Actions>
          </Alert.Root>
        </div>
      </Item>
      <Item title="一部だけ・アイコンの変更">
        <div className="alerts">
          <Alert.Root tone="info">
            <Alert.Icon />
            <Alert.Description>説明だけの場合</Alert.Description>
          </Alert.Root>
          <Alert.Root tone="info">
            <Alert.Title>アイコンがない場合</Alert.Title>
          </Alert.Root>
          <Alert.Root>
            <Alert.Icon>
              <SettingsIcon />
            </Alert.Icon>
            <Alert.Title>アイコンを指定した場合</Alert.Title>
          </Alert.Root>
        </div>
      </Item>
      <Item title="別のテーマの範囲">
        <div className="themes">
          {(["light", "dark"] as const).map((theme) => (
            <div key={theme} data-theme={theme} className="theme">
              <Alert.Root tone="danger">
                <Alert.Icon />
                <Alert.Title>{`data-theme="${theme}"`}</Alert.Title>
              </Alert.Root>
              <SampleTabs />
              <Input aria-label={`契約番号（${theme}）`} disabled defaultValue="C-20481" />
            </div>
          ))}
        </div>
      </Item>
    </section>
  );
}

type Option = { label: string; value: string; group?: string; disabled?: boolean };
const collection = (items: Option[]) =>
  createListCollection({ items, groupBy: (item) => item.group ?? "" });
const departments = collection([
  { label: "営業部", value: "sales" },
  { label: "経理部", value: "accounting" },
  { label: "人事部（準備中）", value: "hr", disabled: true },
  { label: "情報システム部", value: "it" },
]);
const banks = collection([
  { label: "サンプル銀行 本店", value: "a1", group: "普通預金" },
  { label: "サンプル銀行 東京支店", value: "a2", group: "普通預金" },
  { label: "サンプル信用金庫 本店", value: "b1", group: "当座預金" },
]);
const prefectures = collection(
  "北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県"
    .split(" ")
    .map((label) => ({ label, value: label })),
);
const longNames = collection([
  {
    label: "株式会社サンプル商事 東日本営業本部 第一営業部 法人営業課 契約管理グループ",
    value: "long",
  },
  { label: "株式会社サンプル", value: "short" },
]);

function DemoSelect({
  items = departments,
  label,
  placeholder = "部署を選択",
  clearable,
  ...props
}: Omit<ComponentProps<typeof Select.Root<Option>>, "collection"> & {
  items?: typeof departments;
  /** Field の外で使うときの名前 */
  label?: string;
  placeholder?: string;
  clearable?: boolean;
}) {
  return (
    <Select.Root collection={items} {...props}>
      {label && <Select.Label>{label}</Select.Label>}
      <Select.Control>
        <Select.Trigger>
          <Select.ValueText placeholder={placeholder} />
          <Select.Indicator />
        </Select.Trigger>
        {clearable && <Select.ClearTrigger />}
      </Select.Control>
      <Select.Content>
        {items.group().map(([group, options]) => {
          const list = options.map((item) => (
            <Select.Item key={item.value} item={item}>
              <Select.ItemText>{item.label}</Select.ItemText>
              <Select.ItemIndicator />
            </Select.Item>
          ));
          if (!group) return list;
          return (
            <Select.ItemGroup key={group}>
              <Select.ItemGroupLabel>{group}</Select.ItemGroupLabel>
              {list}
            </Select.ItemGroup>
          );
        })}
      </Select.Content>
      <Select.HiddenSelect />
    </Select.Root>
  );
}

function SelectSection() {
  const value = ["sales"];
  return (
    <section>
      <h2>Select</h2>
      <Item title="標準">
        <div className="fields">
          <DemoSelect label="部署" defaultValue={value} />
          <DemoSelect label="部署（未選択）" />
          <DemoSelect label="部署（選択解除）" defaultValue={value} clearable />
          <DemoSelect
            label="口座（グループ）"
            items={banks}
            placeholder="口座を選択"
            defaultValue={["a2"]}
          />
          <DemoSelect
            label="都道府県（候補が多い場合）"
            items={prefectures}
            placeholder="都道府県を選択"
          />
          <DemoSelect
            label="取引先（長い名前）"
            items={longNames}
            defaultValue={["long"]}
            clearable
          />
          <DemoSelect label="通知先（複数選択）" multiple defaultValue={["sales", "it"]} />
        </div>
      </Item>
      <Item title="size">
        <div className="fields">
          {(["xs", "sm", "md", "lg"] satisfies InputSize[]).map((size) => (
            <DemoSelect key={size} label={size} size={size} defaultValue={value} clearable />
          ))}
        </div>
      </Item>
      <Item title="状態">
        <div className="fields">
          <DemoSelect label="disabled" defaultValue={value} disabled clearable />
          <DemoSelect label="disabled（未選択）" disabled />
          <DemoSelect label="readOnly" defaultValue={value} readOnly />
          <DemoSelect label="invalid" invalid />
        </div>
      </Item>
      <Item title="Field">
        <div className="fields">
          <Field.Root required>
            <Field.Label>
              担当部署
              <Field.RequiredIndicator />
            </Field.Label>
            <DemoSelect />
            <Field.HelperText>請求書の問い合わせ先に表示されます。</Field.HelperText>
          </Field.Root>
          <Field.Root required invalid>
            <Field.Label>
              振込先
              <Field.RequiredIndicator />
            </Field.Label>
            <DemoSelect items={banks} placeholder="口座を選択" />
            <Field.ErrorText>振込先を選択してください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
      <Item title="別のテーマの範囲">
        <div className="themes">
          {(["light", "dark"] as const).map((theme) => (
            <div key={theme} className="theme" data-theme={theme}>
              <DemoSelect label={theme} defaultValue={value} />
              <DemoMenu label={`${theme} の操作`} />
            </div>
          ))}
        </div>
      </Item>
    </section>
  );
}

function DemoMenu({ label, disabled }: { label: string; disabled?: boolean }) {
  const [columns, setColumns] = useState(["date"]);
  const [order, setOrder] = useState("new");
  const toggle = (name: string) => (checked: boolean) =>
    setColumns((current) => (checked ? [...current, name] : current.filter((c) => c !== name)));
  return (
    <div className="row">
      <Menu.Root>
        <Menu.Trigger asChild>
          <Button emphasis="outline" disabled={disabled}>
            {label}
          </Button>
        </Menu.Trigger>
        <Menu.Content>
          <Menu.Item value="edit">
            <SettingsIcon />
            <Menu.ItemText>編集</Menu.ItemText>
          </Menu.Item>
          <Menu.Item value="copy">
            <PlusIcon />
            <Menu.ItemText>複製</Menu.ItemText>
          </Menu.Item>
          <Menu.Item value="send" disabled>
            <Menu.ItemText>送信</Menu.ItemText>
          </Menu.Item>
          <Menu.Root>
            <Menu.TriggerItem>出力</Menu.TriggerItem>
            <Menu.Content>
              <Menu.Item value="pdf">PDF</Menu.Item>
              <Menu.Item value="csv">CSV</Menu.Item>
            </Menu.Content>
          </Menu.Root>
          <Menu.Separator />
          <Menu.ItemGroup>
            <Menu.ItemGroupLabel>表示する列</Menu.ItemGroupLabel>
            <Menu.CheckboxItem
              value="date"
              checked={columns.includes("date")}
              onCheckedChange={toggle("date")}
            >
              請求日
            </Menu.CheckboxItem>
            <Menu.CheckboxItem
              value="staff"
              checked={columns.includes("staff")}
              onCheckedChange={toggle("staff")}
            >
              担当者
            </Menu.CheckboxItem>
          </Menu.ItemGroup>
          <Menu.Separator />
          <Menu.RadioItemGroup value={order} onValueChange={(details) => setOrder(details.value)}>
            <Menu.ItemGroupLabel>並び順</Menu.ItemGroupLabel>
            <Menu.RadioItem value="new">新しい順</Menu.RadioItem>
            <Menu.RadioItem value="old">古い順</Menu.RadioItem>
          </Menu.RadioItemGroup>
          <Menu.Separator />
          <Menu.Item value="delete" tone="danger">
            <Menu.ItemText>削除</Menu.ItemText>
          </Menu.Item>
        </Menu.Content>
      </Menu.Root>
    </div>
  );
}

function MenuSection() {
  return (
    <section>
      <h2>Menu</h2>
      <Item title="標準">
        <DemoMenu label="請求書の操作" />
      </Item>
      <Item title="disabled">
        <DemoMenu label="操作（無効）" disabled />
      </Item>
    </section>
  );
}

function DialogSection() {
  return (
    <section>
      <h2>Dialog</h2>
      <Item title="標準">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">通知設定を編集</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>通知設定</Dialog.Title>
              <Dialog.Description>メールで受け取る通知を選択してください。</Dialog.Description>
              <Dialog.Body>
                <Checkbox.Group aria-label="メールで受け取る通知">
                  <Check label="承認の依頼" defaultChecked />
                  <Check label="コメント" />
                </Checkbox.Group>
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.CloseTrigger asChild>
                  <Button emphasis="outline">キャンセル</Button>
                </Dialog.CloseTrigger>
                <Dialog.CloseTrigger asChild>
                  <Button>保存</Button>
                </Dialog.CloseTrigger>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
      <Item title='role="alertdialog"'>
        <div className="row">
          <Dialog.Root role="alertdialog">
            <Dialog.Trigger asChild>
              <Button tone="danger" emphasis="outline">
                請求書を削除
              </Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>請求書を削除しますか？</Dialog.Title>
              <Dialog.Description>削除した請求書は元に戻せません。</Dialog.Description>
              <Dialog.Footer>
                <Dialog.CloseTrigger asChild>
                  <Button emphasis="outline">キャンセル</Button>
                </Dialog.CloseTrigger>
                <Dialog.CloseTrigger asChild>
                  <Button tone="danger">削除</Button>
                </Dialog.CloseTrigger>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
      <Item title="CloseButton">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">取引先を編集</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.CloseButton />
              <Dialog.Title>株式会社サンプル商事 東日本営業本部の取引先情報を編集</Dialog.Title>
              <Dialog.Description>
                変更した内容は、次回の請求書から反映されます。
              </Dialog.Description>
              <Dialog.Body className="stretch">
                <DemoSelect label="都道府県" items={prefectures} placeholder="都道府県を選択" />
                <DemoMenu label="取引先の操作" />
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.CloseTrigger asChild>
                  <Button>保存</Button>
                </Dialog.CloseTrigger>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
      <Item title="長い内容">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">利用規約を表示</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.CloseButton />
              <Dialog.Title>利用規約</Dialog.Title>
              {Array.from({ length: 12 }, (_, index) => (
                <p key={index} className="dialog-body">
                  第{index + 1}条
                  本規約は、本サービスの利用に関する条件を定めるものです。利用者は、本規約に同意したうえで本サービスを利用するものとします。
                </p>
              ))}
              <Dialog.Footer>
                <Dialog.CloseTrigger asChild>
                  <Button>閉じる</Button>
                </Dialog.CloseTrigger>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
    </section>
  );
}

export function App({
  initialPage,
  initialDesign,
  initialTheme,
}: {
  initialPage: PageName;
  initialDesign: DesignName;
  initialTheme: ThemeName;
}) {
  const [page, setPage] = useState(initialPage);
  const [design, setDesign] = useState(initialDesign);
  const [theme, setTheme] = useState(initialTheme);
  const change = (nextDesign: DesignName, nextTheme: ThemeName) => {
    applyDesign(nextDesign, nextTheme);
    writeUrl(page, nextDesign, nextTheme);
    setDesign(nextDesign);
    setTheme(nextTheme);
  };
  return (
    <>
      <header className="header">
        <Switcher
          label="画面"
          options={Object.entries(pages) as [PageName, string][]}
          value={page}
          onChange={(next) => {
            writeUrl(next, design, theme);
            setPage(next);
            window.scrollTo(0, 0);
          }}
        />
        <Switcher
          label="デザイン"
          options={(Object.keys(designs) as DesignName[]).map((name) => [
            name,
            designs[name].label,
          ])}
          value={design}
          onChange={(next) => change(next, theme)}
        />
        <Switcher
          label="テーマ"
          options={Object.entries(themes) as [ThemeName, string][]}
          value={theme}
          onChange={(next) => change(design, next)}
        />
      </header>
      <main>
        {page === "invoices" ? (
          <InvoicesPage />
        ) : (
          <>
            <ButtonSection />
            <IconButtonSection />
            <ActionsSection />
            <LinkSection />
            <CheckboxSection />
            <RadioGroupSection />
            <SwitchSection />
            <InputSection />
            <FieldSection />
            <TabsSection />
            <SelectSection />
            <ComboboxSection />
            <DatePickerSection />
            <NumberInputSection />
            <PasswordInputSection />
            <FileUploadSection />
            <FocusInvalidSection />
            <MenuSection />
            <TableSection />
            <PaginationSection />
            <ProgressSection />
            <StepsSection />
            <BreadcrumbsSection />
            <DescriptionListSection />
            <TimelineSection />
            <BadgeSection />
            <AvatarSection />
            <HeadingSection />
            <CardSection />
            <SkeletonSection />
            <SeparatorSection />
            <KbdSection />
            <EmptySection />
            <ClipboardSection />
            <CollapsibleSection />
            <AccordionSection />
            <SegmentGroupSection />
            <ToggleSection />
            <ToggleGroupSection />
            <FieldsetSection />
            <AffixSection />
            <TimeInputSection />
            <SliderSection />
            <TagsInputSection />
            <PinInputSection />
            <HoverCardSection />
            <ContextMenuSection />
            <CommandSection />
            <SplitterSection />
            <TreeViewSection />
            <AppShellSection />
            <FormResetSection />
            <ShortFormSection />
            <TagSection />
            <AlertSection />
            <DialogSection />
            <DialogFormSection />
            <DrawerSection />
            <PopoverSection />
            <TooltipSection />
            <ToastSection />
          </>
        )}
      </main>
    </>
  );
}
