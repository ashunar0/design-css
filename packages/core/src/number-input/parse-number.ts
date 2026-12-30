// 数は "1234567.5" の形の文字列で扱う。Number にすると、大きな金額で桁が変わるため

const NUMBER = /^-?\d+(?:\.\d+)?$/;

type ReadOptions = { unit?: string; allowNegative?: boolean };

/**
 * 入力した文字を、桁区切りのない数の文字列にする。数として読めなければ undefined。
 * 全角、桁区切り、￥、単位、前後の空白を受け付ける。
 * 入力の途中で桁を足したり消したりすると「1,2345」のようになるので、桁区切りの位置は見ない
 */
export function parseNumber(text: string, { unit = "", allowNegative }: ReadOptions = {}) {
  const unitText = unit.normalize("NFKC").trim();
  const trimUnit = (value: string) =>
    unitText && value.endsWith(unitText) ? value.slice(0, -unitText.length).trim() : value;

  let rest = trimUnit(text.normalize("NFKC").trim());
  let negative = false;
  // 会計の書類での書き方。プラスの値として読まないよう、マイナスを使えない欄では読めないものとして扱う
  const accounting = rest.match(/^\((.+)\)$/) ?? rest.match(/^[△▲](.+)$/);
  if (accounting) {
    if (!allowNegative) return;
    negative = true;
    rest = trimUnit(accounting[1]!.trim());
  }
  // 日本語入力で - のキーを押すと、長音になることがある
  const match = rest.match(/^([-+ー‐‑–—−]?)\s*¥?\s*([-+ー‐‑–—−]?)(\d[\d,]*)?(?:\.(\d*))?$/);
  if (!match) return;
  const [, before, after, integer = "", fraction = ""] = match;
  if (!integer && !fraction) return;
  const sign = before || after;
  if ((before && after) || (accounting && sign)) return;
  if (sign && sign !== "+") negative = true;

  const digits = integer.replaceAll(",", "").replace(/^0+(?=\d)/, "") || "0";
  const decimals = fraction.replace(/0+$/, "");
  const number = decimals ? `${digits}.${decimals}` : digits;
  return negative && number !== "0" ? `-${number}` : number;
}

/** 桁区切りを付ける。数でなければ、そのまま返す */
export function formatNumber(value: string) {
  if (!NUMBER.test(value)) return value;
  const [integer = "", fraction] = value.split(".");
  const grouped = integer.replace(/\B(?=(\d{3})+$)/g, ",");
  return fraction ? `${grouped}.${fraction}` : grouped;
}

const fractionOf = (value: string) => value.split(".")[1] ?? "";

/** a が b より小さければ負、大きければ正 */
function compare(a: string, b: string) {
  const length = Math.max(fractionOf(a).length, fractionOf(b).length);
  // 小数点以下の桁数をそろえて、整数として比べる
  const scale = (value: string) =>
    BigInt(value.split(".")[0] + fractionOf(value).padEnd(length, "0"));
  const [left, right] = [scale(a), scale(b)];
  return left < right ? -1 : left > right ? 1 : 0;
}

export type NumberLimits = {
  min?: number | string;
  max?: number | string;
  allowNegative?: boolean;
  fractionDigits?: number;
};

/** 条件に合わないときのエラー文。合っていれば "" */
export function checkNumber(
  value: string,
  { min, max, allowNegative, fractionDigits = 0 }: NumberLimits,
) {
  if (!NUMBER.test(value)) return "";
  if (!allowNegative && value.startsWith("-")) return "0 以上の数字を入力してください。";
  if (fractionOf(value).length > fractionDigits)
    return fractionDigits
      ? `小数点以下は ${fractionDigits} 桁までで入力してください。`
      : "整数を入力してください。";
  // 1e21 のように、文字列にすると数字だけでなくなるものは比べられない
  const limit = (bound: number | string | undefined) =>
    bound !== undefined && NUMBER.test(`${bound}`) ? `${bound}` : undefined;
  const [lower, upper] = [limit(min), limit(max)];
  if (lower && compare(value, lower) < 0)
    return `${formatNumber(lower)} 以上の数字を入力してください。`;
  if (upper && compare(value, upper) > 0)
    return `${formatNumber(upper)} 以下の数字を入力してください。`;
  return "";
}
