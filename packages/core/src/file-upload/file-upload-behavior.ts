// FileUpload の、ファイルの判定、入力欄への書き戻し、ドラッグ＆ドロップ。React には依存しない

export type FileError = "FILE_INVALID_TYPE" | "FILE_TOO_LARGE" | "FILE_EXISTS" | "TOO_MANY_FILES";

export type RejectedFile = { file: File; errors: FileError[] };

export type FileRules = {
  /** <input type="file"> の accept と同じ書き方（"image/*,.pdf" など） */
  accept?: string;
  maxFiles: number;
  /** 1 件あたりの上限（バイト） */
  maxFileSize: number;
};

function matchesAccept(file: File, accept = "") {
  const tokens = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  const type = file.type.toLowerCase();
  return (
    tokens.length === 0 ||
    tokens.some((token) => {
      if (token === "*/*") return true;
      if (token.startsWith(".")) return file.name.toLowerCase().endsWith(token);
      if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
      return type === token;
    })
  );
}

const isSame = (a: File, b: File) =>
  a.name === b.name && a.size === b.size && a.type === b.type && a.lastModified === b.lastModified;

/**
 * 追加されたファイルを、受け付けるものと受け付けないものに分ける。accepted は、受け付けたあとの全部。
 * ブラウザの accept は、選択する画面の絞り込みだけで、利用者が外せるうえ、ドロップには働かないので、ここで必ず見る
 */
export function selectFiles(added: File[], current: File[], rules: FileRules) {
  // 1 件だけのときは入れ替えになるので、今のファイルは数えない
  const kept = rules.maxFiles > 1 ? current : [];
  const accepted = [...kept];
  const rejected: RejectedFile[] = [];
  for (const file of added) {
    const errors: FileError[] = [];
    if (!matchesAccept(file, rules.accept)) errors.push("FILE_INVALID_TYPE");
    if (file.size > rules.maxFileSize) errors.push("FILE_TOO_LARGE");
    if (accepted.some((other) => isSame(other, file))) errors.push("FILE_EXISTS");
    // ほかの理由で受け付けないファイルに、件数の理由は足さない
    if (errors.length === 0 && accepted.length >= rules.maxFiles) errors.push("TOO_MANY_FILES");
    if (errors.length) rejected.push({ file, errors });
    else accepted.push(file);
  }
  return {
    accepted: accepted.length > kept.length ? accepted : current,
    rejected,
  };
}

/** 一覧と同じファイルが送信されるように、入力欄の中身をそろえる。change は発生しない */
export function writeFiles(input: HTMLInputElement, files: File[]) {
  // jsdom にはない。テストで入力欄に入れたファイルを、そのまま残す
  if (typeof DataTransfer === "undefined") return;
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.files = transfer.files;
}

const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;

/** Dropzone の dragover。ファイルなら、ドロップできるようにして true を返す */
export function acceptDrag(event: DragEvent) {
  if (event.defaultPrevented || !hasFiles(event)) return false;
  event.preventDefault();
  event.dataTransfer!.dropEffect = "copy";
  return true;
}

/** Dropzone の dragleave。中の要素に移っただけなら false */
export function hasLeft(event: DragEvent, zone: HTMLElement) {
  if (event.relatedTarget) return !zone.contains(event.relatedTarget as Node);
  // Safari は relatedTarget を渡さないので、位置で見る
  const { left, right, top, bottom } = zone.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  return x <= left || x >= right || y <= top || y >= bottom;
}

/** Dropzone の drop。ドロップされたファイルを返す。フォルダは中身を読めないので除く */
export function readDrop(event: DragEvent): File[] {
  if (event.defaultPrevented || !hasFiles(event)) return [];
  event.preventDefault();
  return [...event.dataTransfer!.items]
    .filter((item) => item.kind === "file" && !item.webkitGetAsEntry?.()?.isDirectory)
    .flatMap((item) => item.getAsFile() ?? []);
}

/** Dropzone の外にドロップしたときに、ブラウザがそのファイルを開いて、入力中のページが消えるのを防ぐ */
export function preventFileNavigation() {
  const prevent = (event: DragEvent) => {
    if (event.defaultPrevented || !hasFiles(event)) return;
    // 標準の入力欄へのドロップは、ブラウザに任せる
    if ((event.target as Element).closest?.('input[type="file"]:enabled')) return;
    event.preventDefault();
    event.dataTransfer!.dropEffect = "none";
  };
  document.addEventListener("dragover", prevent);
  document.addEventListener("drop", prevent);
  return () => {
    document.removeEventListener("dragover", prevent);
    document.removeEventListener("drop", prevent);
  };
}

/** 1536 → "1.5 KB"。Windows のエクスプローラーと同じく、1024 で単位を上げる */
export function formatFileSize(bytes: number) {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }
  return `${value.toLocaleString("ja-JP", { maximumFractionDigits: 1 })} ${units[index]}`;
}

/** Mac では、濁点が分かれた文字（か + ゛）の名前になることがある。書体によっては離れて表示されるので、1 文字にまとめる */
export const displayName = (file: File) => file.name.normalize("NFC");
