// 短い書き方の型の確認。画面には出さない。tsc が、型エラーになるべき行でエラーにならないことも見つける
import { Combobox, RadioGroup, Select } from "@design-css/react";

const items = [
  { label: "管理者", value: "admin" },
  { label: "編集者", value: "editor" },
] as const;
type Role = "admin" | "editor";
declare const setRole: (value: Role) => void;
declare const setRoleOrNull: (value: Role | null) => void;
declare const role: Role | null;

export const samples = [
  // その場で書いた items からも、値の型が決まる
  <Select
    items={[
      { label: "管理者", value: "admin" },
      { label: "編集者", value: "editor" },
    ]}
    value={role}
    onValueChange={({ value }) => setRole(value)}
  />,
  <Select
    items={["admin", "editor"]}
    value="admin"
    onValueChange={({ value }) => setRole(value)}
  />,
  <Select items={items} value={null} onValueChange={({ value }) => setRole(value)} />,
  <Select
    clearable
    items={items}
    value={role}
    onValueChange={({ value }) => setRoleOrNull(value)}
  />,
  // @ts-expect-error clearable を付けると、null を受け取る
  <Select clearable items={items} onValueChange={({ value }) => setRole(value)} />,
  // @ts-expect-error items にない値
  <Select items={items} value="owner" />,
  // @ts-expect-error items にない値
  <Select items={["admin", "editor"]} defaultValue="owner" />,
  // @ts-expect-error 複数選択は、組み立てる書き方だけ
  <Select items={items} multiple />,
  // @ts-expect-error 値は配列にしない
  <Select items={items} value={["admin"]} />,
  <Combobox items={items} value={role} onValueChange={({ value }) => setRoleOrNull(value)} />,
  <Combobox
    items={["admin", "editor"]}
    value="admin"
    onValueChange={({ value }) => setRoleOrNull(value)}
  />,
  // 項目に足したものを、よみがなの検索に使える
  <Combobox
    items={[{ label: "佐藤", value: "sato", kana: "さとう" }]}
    keywords={(item) => item.kana}
  />,
  // @ts-expect-error 文字をすべて消すと解除されるので、clearable を付けなくても null を受け取る
  <Combobox items={items} onValueChange={({ value }) => setRole(value)} />,
  // @ts-expect-error items にない値
  <Combobox items={items} value="owner" />,
  // @ts-expect-error 複数選択は、組み立てる書き方だけ
  <Combobox items={items} multiple />,
  // @ts-expect-error 値は配列にしない
  <Combobox items={items} value={["admin"]} />,
  <RadioGroup items={items} value={role} onChange={(event) => setRole(event.target.value)} />,
  // @ts-expect-error items にない値
  <RadioGroup items={items} value="owner" />,
  // @ts-expect-error items にない値
  <RadioGroup items={[{ label: "管理者", value: "admin" }]} defaultValue="owner" />,
];
