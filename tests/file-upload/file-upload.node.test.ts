// ファイルの判定と、大きさと名前の表示。DOM を使わないので、Node.js だけで動かす
import { expect, test } from "vitest";
import {
  displayName,
  formatFileSize,
  selectFiles,
} from "../../packages/core/src/file-upload/file-upload-behavior";

const file = (name: string, { size = 10, type = "application/pdf" } = {}) =>
  new File([new Uint8Array(size)], name, { type, lastModified: 1 });
const [a, b, c] = ["a.pdf", "b.pdf", "c.pdf"].map((name) => file(name)) as [File, File, File];
const image = file("写真", { type: "image/png" });
const text = file("メモ.txt", { type: "text/plain" });
const capital = file("A.PDF", { type: "" });
// Windows では、CSV の形式が Excel のものになることがある
const csv = file("明細.csv", { type: "application/vnd.ms-excel" });
const large = file("large.pdf", { size: 101 });
const largeText = file("large.txt", { size: 101, type: "text/plain" });

const documents = { accept: "image/*, .pdf", maxFiles: 3, maxFileSize: 100 };
const single = { accept: ".csv,.pdf", maxFiles: 1, maxFileSize: 100 };
test.each([
  ["拡張子の大文字と image/* を受け付ける", [capital, image], [], documents, [capital, image], []],
  ["形式の違うファイル", [text, a], [], documents, [a], [[text, "FILE_INVALID_TYPE"]]],
  ["拡張子が合えば、形式が Excel でも受け付ける", [csv], [], single, [csv], []],
  ["大きすぎるファイル", [large], [a], documents, [a], [[large, "FILE_TOO_LARGE"]]],
  [
    "理由が 2 つ",
    [largeText],
    [],
    documents,
    [],
    [[largeText, "FILE_INVALID_TYPE", "FILE_TOO_LARGE"]],
  ],
  [
    "上限の件数まで受け付ける",
    [b, c, image],
    [a],
    documents,
    [a, b, c],
    [[image, "TOO_MANY_FILES"]],
  ],
  ["同じファイル", [file("a.pdf"), b], [a], documents, [a, b], [["a.pdf", "FILE_EXISTS"]]],
  [
    "同じ名前でも、中身が違えば受け付ける",
    [file("a.pdf", { size: 20 })],
    [a],
    documents,
    ["a.pdf", "a.pdf"],
    [],
  ],
  ["1 件だけのときは入れ替える", [b], [a], single, [b], []],
  [
    "1 件だけのとき、受け付けないなら今のファイルを残す",
    [text],
    [a],
    single,
    [a],
    [[text, "FILE_INVALID_TYPE"]],
  ],
] as const)("%s", (_, added, current, rules, accepted, rejected) => {
  const name = (value: File | string) => (typeof value === "string" ? value : value.name);
  const result = selectFiles([...added], [...current], rules);
  expect(result.accepted.map(name)).toEqual(accepted.map(name));
  expect(result.rejected.map((item) => [item.file.name, ...item.errors])).toEqual(
    rejected.map(([value, ...errors]) => [name(value), ...errors]),
  );
});

test("大きさを読みやすい単位で表示し、分かれた濁点を 1 文字にまとめる", () => {
  expect([0, 1023, 1024, 1536, 2 * 1024 ** 2, 5000 * 1024 ** 3].map(formatFileSize)).toEqual([
    "0 B",
    "1,023 B",
    "1 KB",
    "1.5 KB",
    "2 MB",
    "5,000 GB",
  ]);
  // Mac の Finder で付けた名前
  expect(displayName(file("請求書（がぎぐ）.pdf".normalize("NFD")))).toBe("請求書（がぎぐ）.pdf");
});
