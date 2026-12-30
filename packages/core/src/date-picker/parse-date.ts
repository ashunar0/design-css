// 日付は "2026-12-28" の文字列で扱う。Date にすると、タイムゾーンによって前後の日にずれるため

const pad = (value: number, length: number) => String(value).padStart(length, "0");

const toIso = (year: number, month: number, day: number) =>
  `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;

/** 2 月 30 日のように、存在しない日付なら undefined */
function checkDate(year: number, month: number, day: number) {
  // 1000 年より前は、入力の間違いとみなす。Date.UTC は 0〜99 年を 1900 年代にする
  if (year < 1000) return;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return;
  return toIso(year, month, day);
}

/** 端末の時計での今日 */
export function today() {
  const now = new Date();
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function isIsoDate(value: string | undefined): value is string {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return !!match && checkDate(+match[1]!, +match[2]!, +match[3]!) === value;
}

/** 欄に表示する形。2026/12/28 */
export const formatDate = (value: string | undefined) =>
  isIsoDate(value) ? value.replaceAll("-", "/") : "";

/**
 * 入力した文字を "2026-12-28" にする。解釈できなければ undefined。
 * 2026/12/28・2026-12-28・2026.12.28・2026年12月28日・20261228 と、全角で書いたものを受け付ける。
 * 年を省いて 12/28 と書いた場合は、今年とみなす
 */
export function parseDate(text: string) {
  const normalized = text
    .normalize("NFKC")
    // 日本語入力で - のキーを押すと、長音になることがある
    .replace(/[ー‐‑–—−]/g, "-")
    .replace(/\s/g, "");
  const match =
    normalized.match(/^(\d{4})(\d{2})(\d{2})$/) ??
    normalized.match(/^(?:(\d{4})[/.\-年])?(\d{1,2})[/.\-月](\d{1,2})日?$/);
  if (!match) return;
  const [, year, month, day] = match;
  return checkDate(year ? +year : new Date().getFullYear(), +month!, +day!);
}
