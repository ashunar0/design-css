import type { BadgeTone } from "@design-css/react";

export type Status = "draft" | "pending" | "sent" | "paid" | "overdue";
export const statuses: { value: Status; label: string; tone: BadgeTone }[] = [
  { value: "draft", label: "下書き", tone: "neutral" },
  { value: "pending", label: "承認待ち", tone: "warning" },
  { value: "sent", label: "送付済み", tone: "info" },
  { value: "paid", label: "入金済み", tone: "success" },
  { value: "overdue", label: "期限超過", tone: "danger" },
];

export const clients = [
  { value: "shoji", label: "株式会社サンプル商事", kana: "さんぷるしょうじ" },
  { value: "seisaku", label: "サンプル製作所", kana: "さんぷるせいさくじょ" },
  { value: "butsuryu", label: "サンプル物流株式会社", kana: "さんぷるぶつりゅう" },
  { value: "insatsu", label: "合同会社サンプル印刷", kana: "さんぷるいんさつ" },
  { value: "kensetsu", label: "サンプル建設株式会社 東日本営業本部", kana: "さんぷるけんせつ" },
  { value: "shokuhin", label: "サンプル食品株式会社", kana: "さんぷるしょくひん" },
];
export const clientName = (value: string) =>
  clients.find((client) => client.value === value)!.label;

export const methods = [
  { value: "transfer", label: "銀行振込" },
  { value: "debit", label: "口座振替" },
  { value: "card", label: "クレジットカード" },
];

export type Invoice = {
  id: string;
  client: string;
  status: Status;
  issued: string;
  due: string;
  amount: number;
  method: string;
  memo: string;
  mail: boolean;
};

const date = (days: number) => new Date(Date.UTC(2026, 11, 28 - days)).toISOString().slice(0, 10);

/** 架空のデータ。何度開いても同じ内容になる */
export const invoices: Invoice[] = Array.from({ length: 96 }, (_, index) => {
  const issued = Math.floor(index * 1.5);
  return {
    id: `INV-${String(296 - index).padStart(4, "0")}`,
    client: clients[(index * 5 + Math.floor(index / 4)) % clients.length]!.value,
    status: index < 24 ? statuses[(index * 2) % 3]!.value : index % 9 === 0 ? "overdue" : "paid",
    issued: date(issued),
    due: date(issued - 30),
    amount: ((index * 7919) % 380) * 1100 + 33000,
    method: methods[index % 5 === 0 ? 1 : index % 11 === 0 ? 2 : 0]!.value,
    memo: "",
    mail: index % 4 !== 0,
  };
});

export const yen = (value: number) => `¥${value.toLocaleString("ja-JP")}`;
export const slashed = (value: string) => value.replaceAll("-", "/");
