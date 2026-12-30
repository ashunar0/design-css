// Tooltip の見本
import { Button, Dialog, IconButton, Popover, Tooltip } from "ui";
import { classes, useDirect, useState } from "lib";

function Tooltips() {
  return (
    <div>
      <Tooltip.Root>
        <Tooltip.Trigger>素のボタン</Tooltip.Trigger>
        <Tooltip.Content>最終更新: 12月28日</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root id="edit" positioning={{ placement: "right" }}>
        <Tooltip.Trigger asChild aria-describedby="note">
          <IconButton label="編集">
            <i />
          </IconButton>
        </Tooltip.Trigger>
        <Tooltip.Content {...classes("content")} style={{ maxWidth: "10rem" }}>
          編集
        </Tooltip.Content>
      </Tooltip.Root>
    </div>
  );
}

/** HTML を比べる見本 */
export const markup = { Tooltips };

function Behavior() {
  const [log, setLog] = useState([]);
  const [disabled, setDisabled] = useState(false);
  const add = (name) => () => setLog((all) => [...all, name]);
  return (
    <main style={{ display: "grid", gap: "6rem", justifyItems: "start", padding: "6rem" }}>
      {/* 負荷が高いと、マウスを説明の上に移すだけで 1 秒近くかかることがあるので、消えるまでの時間を長くする */}
      <Tooltip.Root
        openDelay={100}
        closeDelay={1500}
        onOpenChange={({ open }) => add(open ? "表示" : "非表示")()}
      >
        <Tooltip.Trigger
          onFocus={add("Trigger の onFocus")}
          onBlur={add("Trigger の onBlur")}
          onPointerEnter={add("Trigger の onPointerEnter")}
          asChild
        >
          <Button onFocus={add("Button の onFocus")} onClick={add("クリック")}>
            再計算
          </Button>
        </Tooltip.Trigger>
        <Tooltip.Content>消費税と合計金額を計算し直します。</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root openDelay={60_000}>
        <Tooltip.Trigger asChild>
          <IconButton label="削除">
            <i>×</i>
          </IconButton>
        </Tooltip.Trigger>
        <Tooltip.Content>削除</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root openDelay={0} disabled={disabled}>
        <Tooltip.Trigger asChild>
          <Button>無効にできる</Button>
        </Tooltip.Trigger>
        <Tooltip.Content>無効にできる説明</Tooltip.Content>
      </Tooltip.Root>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button>Dialog を開く</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>請求書</Dialog.Title>
          <Tooltip.Root openDelay={0}>
            <Tooltip.Trigger asChild>
              <Button>中の再計算</Button>
            </Tooltip.Trigger>
            <Tooltip.Content>中の説明</Tooltip.Content>
          </Tooltip.Root>
        </Dialog.Content>
      </Dialog.Root>
      <Popover.Root>
        <Tooltip.Root openDelay={0}>
          <Tooltip.Trigger asChild>
            <Popover.Trigger asChild>
              <Button>絞り込み</Button>
            </Popover.Trigger>
          </Tooltip.Trigger>
          <Tooltip.Content>条件で絞り込みます。</Tooltip.Content>
        </Tooltip.Root>
        <Popover.Content aria-label="条件">
          <button type="button">適用</button>
        </Popover.Content>
      </Popover.Root>
      <div>
        <button type="button" onClick={() => setDisabled(true)}>
          無効にする
        </button>
        <button type="button" onClick={() => setLog([])}>
          記録を消す
        </button>
        <output data-testid="log">{log.join("、")}</output>
      </div>
    </main>
  );
}

/** Hono では、signal をそのまま渡す */
function Direct() {
  const [open, setOpen] = useDirect(false);
  const [disabled, setDisabled] = useDirect(false);
  return (
    <main style={{ display: "grid", gap: "6rem", justifyItems: "start", padding: "6rem" }}>
      <Tooltip.Root disabled={disabled} openDelay={0} closeDelay={0}>
        <Tooltip.Trigger asChild>
          <Button>承認</Button>
        </Tooltip.Trigger>
        <Tooltip.Content>申請者に通知されます。</Tooltip.Content>
      </Tooltip.Root>
      <Tooltip.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Tooltip.Trigger>差し戻し</Tooltip.Trigger>
        <Tooltip.Content>申請者が修正できます。</Tooltip.Content>
      </Tooltip.Root>
      <div>
        <button onClick={() => setDisabled(true)}>無効にする</button>
        <button onClick={() => setDisabled(false)}>有効にする</button>
        <button onClick={() => setOpen(true)}>外から表示</button>
      </div>
    </main>
  );
}

/** 操作を確かめる画面 */
export const scenes = { Behavior, Direct };
