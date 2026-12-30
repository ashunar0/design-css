type Area = "local" | "session";

// ブラウザの設定で保存が禁止されていると、localStorage を参照しただけで例外になる。必ず try の中で呼ぶ
const storageOf = (area: Area) => (area === "local" ? localStorage : sessionStorage);

/** localStorage か sessionStorage の値を返す。値がない場合と、使えない場合（サーバーを含む）は null */
export function readStorage(area: Area, key: string): string | null {
  try {
    return storageOf(area).getItem(key);
  } catch {
    return null;
  }
}

/** 値を保存する。null を渡すと削除する。使えない場合と、容量を超えた場合は false を返し、前の値を残す */
export function writeStorage(area: Area, key: string, value: string | null): boolean {
  try {
    if (value === null) storageOf(area).removeItem(key);
    else storageOf(area).setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
