import { useState } from "react";
import {
  Button,
  Combobox,
  Dialog,
  Field,
  useComboboxCollection,
  type InputSize,
} from "@design-css/react";
import { Item } from "../item";
import { DemoRadioGroup } from "./radio-group";
import { DemoSwitch } from "./switch";

type Option = { value: string; label: string; kana?: string; group?: string; disabled?: boolean };
const departments: Option[] = [
  { label: "営業部", value: "sales", kana: "えいぎょうぶ" },
  { label: "経理部", value: "accounting", kana: "けいりぶ" },
  { label: "人事部（準備中）", value: "hr", kana: "じんじぶ", disabled: true },
  { label: "情報システム部", value: "it", kana: "じょうほうしすてむぶ" },
];
const banks: Option[] = [
  { label: "サンプル銀行 本店", value: "a1", group: "普通預金" },
  { label: "サンプル銀行 東京支店", value: "a2", group: "普通預金" },
  { label: "サンプル信用金庫 本店", value: "b1", group: "当座預金" },
];
const prefectures: Option[] = (
  "北海道:ほっかいどう 青森県:あおもりけん 岩手県:いわてけん 宮城県:みやぎけん 秋田県:あきたけん 山形県:やまがたけん " +
  "福島県:ふくしまけん 茨城県:いばらきけん 栃木県:とちぎけん 群馬県:ぐんまけん 埼玉県:さいたまけん 千葉県:ちばけん " +
  "東京都:とうきょうと 神奈川県:かながわけん 新潟県:にいがたけん 富山県:とやまけん 石川県:いしかわけん 福井県:ふくいけん"
)
  .split(" ")
  .map((text) => text.split(":"))
  .map(([label = "", kana]) => ({ label, value: label, kana }));
const longNames: Option[] = [
  {
    label: "株式会社サンプル商事 東日本営業本部 第一営業部 法人営業課 契約管理グループ",
    value: "long",
  },
  { label: "株式会社サンプル", value: "short" },
];

export function DemoCombobox({
  items = departments,
  label,
  placeholder = "部署を検索",
  clearable,
  tags,
  ...props
}: Omit<Parameters<typeof Combobox.Root<Option>>[0], "collection" | "children"> & {
  items?: Option[];
  /** Field の外で使うときの名前 */
  label?: string;
  placeholder?: string;
  clearable?: boolean;
  /** 選択した項目を欄の中に Tag で並べる */
  tags?: boolean;
}) {
  const list = useComboboxCollection({
    items,
    keywords: (item) => item.kana ?? "",
    groupBy: (item) => item.group ?? "",
  });
  return (
    <Combobox.Root {...list} {...props}>
      {label && <Combobox.Label>{label}</Combobox.Label>}
      <Combobox.Control>
        <Combobox.Input tags={tags} placeholder={placeholder} />
        {clearable && <Combobox.ClearTrigger />}
        <Combobox.Trigger />
      </Combobox.Control>
      <Combobox.Content>
        {list.collection.group().map(([group, options]) => {
          const nodes = options.map((item) => (
            <Combobox.Item key={item.value} item={item}>
              <Combobox.ItemText>{item.label}</Combobox.ItemText>
              <Combobox.ItemIndicator />
            </Combobox.Item>
          ));
          if (!group) return nodes;
          return (
            <Combobox.ItemGroup key={group} id={group}>
              <Combobox.ItemGroupLabel>{group}</Combobox.ItemGroupLabel>
              {nodes}
            </Combobox.ItemGroup>
          );
        })}
        <Combobox.Empty />
      </Combobox.Content>
    </Combobox.Root>
  );
}

function MultipleCombobox() {
  const [value, setValue] = useState(["sales"]);
  return (
    <Field.Root>
      <Field.Label>送付先（複数選択）</Field.Label>
      <DemoCombobox multiple value={value} onValueChange={(details) => setValue(details.value)} />
      <Field.HelperText>
        選択中:{" "}
        {departments
          .filter((item) => value.includes(item.value))
          .map((item) => item.label)
          .join("、") || "なし"}
      </Field.HelperText>
    </Field.Root>
  );
}

/** 3 つの部品の送信とリセット */
function FormSample() {
  const [result, setResult] = useState("");
  return (
    <form
      className="stretch"
      data-testid="form"
      onSubmit={(event) => {
        event.preventDefault();
        setResult(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
    >
      <Field.Root required>
        <Field.Label>
          担当部署
          <Field.RequiredIndicator />
        </Field.Label>
        <DemoCombobox name="department" clearable />
      </Field.Root>
      <Field.Root>
        <Field.Label>所在地</Field.Label>
        <DemoCombobox
          name="prefecture"
          items={prefectures}
          defaultValue={["東京都"]}
          placeholder="都道府県を検索"
        />
      </Field.Root>
      <Field.Root required>
        <Field.Label>
          支払い方法
          <Field.RequiredIndicator />
        </Field.Label>
        <DemoRadioGroup name="method" />
      </Field.Root>
      <DemoSwitch name="notify" label="メールで通知する" defaultChecked />
      <div className="row">
        <Button type="submit">送信</Button>
        <Button type="reset" emphasis="outline">
          リセット
        </Button>
      </div>
      <output>{decodeURIComponent(result)}</output>
    </form>
  );
}

export function ComboboxSection() {
  const value = ["sales"];
  return (
    <section id="combobox">
      <h2>Combobox</h2>
      <Item title="標準">
        <div className="fields">
          <DemoCombobox label="所属" defaultValue={value} />
          <DemoCombobox label="所属（未選択）" />
          <DemoCombobox label="所属（選択解除）" defaultValue={value} clearable />
          <DemoCombobox
            label="入金先（グループ別）"
            items={banks}
            placeholder="口座を検索"
            defaultValue={["a2"]}
          />
          <DemoCombobox
            label="所在地（候補が多い場合）"
            items={prefectures}
            placeholder="都道府県を検索"
          />
          <DemoCombobox
            label="仕入先（長い名前）"
            items={longNames}
            defaultValue={["long"]}
            clearable
          />
          <DemoCombobox
            label="件名（候補にない文字も入力可）"
            allowCustomValue
            placeholder="件名を入力"
          />
          <MultipleCombobox />
        </div>
      </Item>
      <Item title="複数選択の Tag">
        <div className="fields">
          <DemoCombobox label="共有先（1 件）" multiple tags defaultValue={value} />
          <DemoCombobox
            label="共有先（複数）"
            multiple
            tags
            clearable
            defaultValue={["sales", "accounting", "it"]}
          />
          <DemoCombobox
            label="共有先（長い名前）"
            items={longNames}
            multiple
            tags
            defaultValue={["long", "short"]}
          />
          <DemoCombobox label="共有先 sm" multiple tags size="sm" defaultValue={value} />
          <DemoCombobox label="共有先 disabled" multiple tags disabled defaultValue={value} />
          <DemoCombobox label="共有先 readOnly" multiple tags readOnly defaultValue={value} />
          <DemoCombobox label="共有先 invalid" multiple tags invalid defaultValue={value} />
        </div>
      </Item>
      <Item title="size">
        <div className="fields">
          {(["xs", "sm", "md", "lg"] satisfies InputSize[]).map((size) => (
            <DemoCombobox
              key={size}
              label={`検索 ${size}`}
              size={size}
              defaultValue={value}
              clearable
            />
          ))}
        </div>
      </Item>
      <Item title="状態">
        <div className="fields">
          <DemoCombobox label="検索 disabled" defaultValue={value} disabled clearable />
          <DemoCombobox label="検索 readOnly" defaultValue={value} readOnly clearable />
          <DemoCombobox label="検索 invalid" invalid />
        </div>
      </Item>
      <Item title="Field">
        <div className="fields">
          <Field.Root required invalid>
            <Field.Label>
              申請先
              <Field.RequiredIndicator />
            </Field.Label>
            <DemoCombobox />
            <Field.HelperText>承認する部署を選択します。</Field.HelperText>
            <Field.ErrorText>申請先を選択してください。</Field.ErrorText>
          </Field.Root>
        </div>
      </Item>
      <Item title="フォーム">
        <FormSample />
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">担当者を変更</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>担当者を変更</Dialog.Title>
              <Dialog.Body className="stretch">
                <DemoCombobox label="変更後の部署" items={prefectures} placeholder="部署を検索" />
                <DemoSwitch label="変更を通知する" />
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.CloseTrigger asChild>
                  <Button>変更</Button>
                </Dialog.CloseTrigger>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
      <Item title="別のテーマの範囲">
        <div className="themes">
          {(["light", "dark"] as const).map((theme) => (
            <div key={theme} className="theme" data-theme={theme}>
              <DemoCombobox label={`検索（${theme}）`} defaultValue={value} />
              <DemoRadioGroup
                aria-label={`支払い方法（${theme}）`}
                orientation="horizontal"
                defaultValue="card"
              />
              <DemoSwitch label={`通知（${theme}）`} defaultChecked />
            </div>
          ))}
        </div>
      </Item>
    </section>
  );
}
