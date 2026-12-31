// Popover の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Popover } from "#ui/popover";

const below = { placement: "bottom-start" };

export const Basic = () => (
  <main style={{ height: "40rem" }}>
    <Popover.Root positioning={below}>
      <Popover.Trigger>条件</Popover.Trigger>
      <Popover.Content aria-label="条件の中身">
        <input aria-label="取引先" />
      </Popover.Content>
    </Popover.Root>
    <button>次のボタン</button>
  </main>
);

/** 中に、閉じるボタンとリンクがある */
export const Closable = () => (
  <main>
    <Popover.Root positioning={below}>
      <Popover.Trigger>条件</Popover.Trigger>
      <Popover.Content aria-label="条件の中身">
        <input aria-label="取引先" />
        <Popover.CloseTrigger>適用</Popover.CloseTrigger>
        <Popover.CloseTrigger asChild>
          <a href="#list">一覧へ</a>
        </Popover.CloseTrigger>
      </Popover.Content>
    </Popover.Root>
  </main>
);

/** 閉じる操作を断る */
export function Refused() {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <main>
      <Popover.Root
        open={open}
        onOpenChange={(details) => (details.open ? setOpen(true) : setCount((count) => count + 1))}
      >
        <Popover.Trigger>条件</Popover.Trigger>
        <Popover.Content aria-label="条件の中身">
          <button onClick={() => setOpen(false)}>中断</button>
        </Popover.Content>
      </Popover.Root>
      <output>{count}</output>
    </main>
  );
}

/** 開いている間だけ描画し、押したボタンの近くに 1 つだけ表示する */
export function Shared() {
  const [anchor, setAnchor] = useState(null);
  return (
    <main style={{ display: "flex", gap: "20rem" }}>
      {["左", "右"].map((name) => (
        <div key={name}>
          <button onClick={(event) => setAnchor(event.currentTarget)}>{name}</button>
        </div>
      ))}
      {anchor && (
        <Popover.Root
          open
          onOpenChange={({ open }) => !open && setAnchor(null)}
          anchor={anchor}
          positioning={below}
        >
          <Popover.Content aria-label="リアクション">
            <input aria-label="検索" />
          </Popover.Content>
        </Popover.Root>
      )}
    </main>
  );
}
