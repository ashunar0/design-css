export type PaginationPage =
  | { type: "page"; value: number }
  | { type: "ellipsis"; side: "start" | "end" };

const numbers = (start: number, end: number): PaginationPage[] =>
  Array.from({ length: Math.max(end - start + 1, 0) }, (_, index) => ({
    type: "page",
    value: start + index,
  }));

/**
 * 両端の boundaryCount 個と、現在のページの左右 siblingCount 個を並べ、間を省略する。
 * ページを移動しても全体の幅が変わらないように、端の近くでは番号を増やして個数をそろえる
 */
export function getPages(
  page: number,
  totalPages: number,
  siblingCount: number,
  boundaryCount: number,
): PaginationPage[] {
  // 現在のページと左右、両端、省略 2 つ
  const slots = siblingCount * 2 + 3 + boundaryCount * 2;
  if (totalPages <= slots) return numbers(1, totalPages);

  const inner = slots - 1 - boundaryCount;
  const first = numbers(1, boundaryCount);
  const last = numbers(totalPages - boundaryCount + 1, totalPages);
  const start: PaginationPage = { type: "ellipsis", side: "start" };
  const end: PaginationPage = { type: "ellipsis", side: "end" };
  // 隠れる番号が 1 つだけなら、省略せずに番号を表示する
  if (page - siblingCount <= boundaryCount + 2) return [...numbers(1, inner), end, ...last];
  if (page + siblingCount >= totalPages - boundaryCount - 1)
    return [...first, start, ...numbers(totalPages - inner + 1, totalPages)];
  return [...first, start, ...numbers(page - siblingCount, page + siblingCount), end, ...last];
}
