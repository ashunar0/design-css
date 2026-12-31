// Pagination の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Pagination } from "#ui/pagination";

/** 使う側がページを持つ。196 件を 20 件ずつ表示する */
export function Controlled() {
  const [page, setPage] = useState(5);
  const [count, setCount] = useState(196);
  const [calls, setCalls] = useState(0);
  return (
    <div>
      <Pagination.Root
        count={count}
        pageSize={20}
        page={page}
        onPageChange={(details) => {
          setPage(details.page);
          setCalls((n) => n + 1);
        }}
      >
        <Pagination.PrevTrigger />
        <Pagination.Items />
        <Pagination.NextTrigger />
        <Pagination.Context>
          {({ pageRange, setPage }) => (
            <span>
              <span data-testid="range">{`${pageRange.start + 1}〜${pageRange.end}`}</span>
              <button type="button" onClick={() => setPage(1)}>
                先頭に移動
              </button>
            </span>
          )}
        </Pagination.Context>
      </Pagination.Root>
      <output>{calls}</output>
      <button type="button" onClick={() => setCount(30)}>
        30 件に絞り込む
      </button>
    </div>
  );
}

export const Refused = () => <Pagination.Root count={48} page={1} />;

export const Links = () => (
  <Pagination.Root
    count={20}
    page={2}
    getPageUrl={({ page, pageSize }) => `#${page}-${pageSize}`}
  />
);

const RouterLink = ({ to, children, ...props }) => (
  <a href={`#${to}`} {...props}>
    {children}
  </a>
);
/** ルーターの Link を渡す */
export const Slots = () => (
  <Pagination.Root count={48}>
    <Pagination.PrevTrigger asChild>
      <RouterLink to="prev">前へ</RouterLink>
    </Pagination.PrevTrigger>
    <Pagination.Item value={1} />
    <Pagination.Item value={2} onClick={(event) => event.preventDefault()} />
    <Pagination.NextTrigger asChild>
      <RouterLink to="next">次へ</RouterLink>
    </Pagination.NextTrigger>
  </Pagination.Root>
);
