// 時刻は "09:30" の文字列で扱う。<input type="time"> の値と同じ形

const pad = (value: number) => String(value).padStart(2, "0");

export const isIsoTime = (value: string | undefined): value is string =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(value ?? "");

/**
 * 入力した文字を "09:30" にする。解釈できなければ undefined。
 * 9:30・0930・930・9時30分・9時半・午後3時・3:30 PM と、全角で書いたものを受け付ける。
 * 9 や 09 のように数字が 1 つか 2 つだけの場合は、「時」とみなす
 */
export function parseTime(text: string) {
  const normalized = text.normalize("NFKC").replace(/\s/g, "").toLowerCase();
  const match = normalized.match(
    /^(午前|午後|am|pm)?(\d{1,2})(?:(?:[:時](\d{1,2})分?|時(半)?)|(\d{2}))?(?::00)?(am|pm)?$/,
  );
  if (!match) return;
  const [, before, hourText, separated, half, joined, after] = match;
  if (before && after) return;
  const minute = half ? 30 : Number(separated ?? joined ?? 0);
  let hour = Number(hourText);
  const period = before ?? after;
  if (period) {
    // 午前 0 時と午後 0 時は、どちらも使う
    if (hour > 12) return;
    hour = (hour % 12) + (/午後|pm/.test(period) ? 12 : 0);
  }
  const time = `${pad(hour)}:${pad(minute)}`;
  return isIsoTime(time) ? time : undefined;
}

/** 条件に合わないときのエラー文。合っていれば "" */
export function checkTime(value: string, { min, max }: { min?: string; max?: string }) {
  if (!isIsoTime(value)) return "";
  if (min && value < min) return `${min} 以降の時刻を入力してください。`;
  if (max && value > max) return `${max} 以前の時刻を入力してください。`;
  return "";
}
