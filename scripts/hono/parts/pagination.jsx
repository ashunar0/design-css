// Pagination の見本
import { Button, Pagination } from "ui";
import { useState } from "lib";

const RouterLink = ({ to, children, ...props }) => (
  <a href={`#${to}`} {...props}>
    {children}
  </a>
);

function Markup() {
  return (
    <div>
      <Pagination.Root count={48} />
      <Pagination.Root aria-label="省略あり" count={2400} defaultPage={120} siblingCount={2} />
      <Pagination.Root
        aria-label="リンク"
        count={48}
        page={5}
        getPageUrl={({ page, pageSize }) => `?page=${page}&size=${pageSize}`}
      />
      <Pagination.Root aria-label="1 ページだけ" count={3}>
        <Pagination.FirstTrigger />
        <Pagination.Items />
        <Pagination.LastTrigger disabled />
      </Pagination.Root>
      <Pagination.Root
        aria-label="1 ページだけのリンク"
        count={3}
        getPageUrl={({ page }) => `#${page}`}
      >
        <Pagination.PrevTrigger />
        <Pagination.NextTrigger disabled />
      </Pagination.Root>
      <Pagination.Root aria-label="ルーターのリンク" count={20} page={1}>
        <Pagination.PrevTrigger asChild>
          <RouterLink to="prev">前へ</RouterLink>
        </Pagination.PrevTrigger>
        <Pagination.Item value={1} asChild>
          <RouterLink to="1">1</RouterLink>
        </Pagination.Item>
        <Pagination.Item value={2}>二</Pagination.Item>
        <Pagination.Ellipsis>他</Pagination.Ellipsis>
      </Pagination.Root>
    </div>
  );
}

function Behavior() {
  const [page, setPage] = useState(5);
  const [count, setCount] = useState(196);
  const [calls, setCalls] = useState(0);
  return (
    <main>
      <Pagination.Root
        aria-label="請求書"
        count={count}
        pageSize={20}
        page={page}
        onPageChange={(details) => {
          setPage(details.page);
          setCalls((n) => n + 1);
        }}
      >
        <Pagination.FirstTrigger />
        <Pagination.PrevTrigger />
        <Pagination.Items />
        <Pagination.NextTrigger />
        <Pagination.LastTrigger />
        <Pagination.Context>
          {({ pageRange, count, setPage }) => (
            <span>
              <span data-testid="range">
                {pageRange.start + 1}〜{pageRange.end} 件 / {count} 件
              </span>
              <Button onClick={() => setPage(2)}>2 ページ目に移動</Button>
            </span>
          )}
        </Pagination.Context>
      </Pagination.Root>
      <output data-testid="calls">{calls}</output>
      <Button onClick={() => setCount(30)}>絞り込む</Button>
      <Pagination.Root aria-label="値を任せる" count={48} />
      <Pagination.Root aria-label="ルーターのリンク" count={48}>
        <Pagination.PrevTrigger asChild>
          <RouterLink to="prev">前へ</RouterLink>
        </Pagination.PrevTrigger>
        <Pagination.Item value={1} />
        <Pagination.Item value={2} onClick={(event) => event.preventDefault()} />
        <Pagination.NextTrigger asChild>
          <RouterLink to="next">次へ</RouterLink>
        </Pagination.NextTrigger>
      </Pagination.Root>
      <Pagination.Root aria-label="変更を断る" count={48} page={1} />
    </main>
  );
}

export const markup = { Markup };
export const scenes = { Behavior };
