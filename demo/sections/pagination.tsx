import { useState } from "react";
import { Pagination } from "@design-css/react";
import { Item } from "../item";

function Controlled() {
  const [page, setPage] = useState(5);
  return (
    <div className="stack">
      <Pagination.Root
        aria-label="請求書のページ送り"
        count={196}
        pageSize={20}
        page={page}
        onPageChange={(details) => setPage(details.page)}
      >
        <Pagination.FirstTrigger />
        <Pagination.PrevTrigger />
        <Pagination.Items />
        <Pagination.NextTrigger />
        <Pagination.LastTrigger />
        <Pagination.Context>
          {({ pageRange, count }) => (
            <span>
              {pageRange.start + 1}〜{pageRange.end} 件 / {count} 件
            </span>
          )}
        </Pagination.Context>
      </Pagination.Root>
    </div>
  );
}

export function PaginationSection() {
  return (
    <section id="pagination">
      <h2>Pagination</h2>
      <Item title="標準">
        <Pagination.Root aria-label="標準のページ送り" count={48} />
      </Item>
      <Item title="省略あり">
        <Pagination.Root aria-label="省略ありのページ送り" count={2400} defaultPage={120} />
      </Item>
      <Item title="最初・最後のボタン">
        <Controlled />
      </Item>
      <Item title="リンク">
        <Pagination.Root
          aria-label="リンクのページ送り"
          count={48}
          page={5}
          getPageUrl={({ page }) => `#page-${page}`}
        />
      </Item>
      <Item title="1 ページだけ">
        <Pagination.Root aria-label="1 ページだけのページ送り" count={3} />
      </Item>
    </section>
  );
}
