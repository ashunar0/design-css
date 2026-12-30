import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Button,
  Combobox,
  Dialog,
  Field,
  Menu,
  Popover,
  Select,
  createListCollection,
} from "@design-css/react";
import { Item } from "../item";

const visibilities = createListCollection({
  items: [
    { label: "全員", value: "all" },
    { label: "担当者のみ", value: "members" },
  ],
});

const assignees = createListCollection({ items: ["佐藤 花子", "鈴木 一郎"] });

/** 開くとすぐに入力でき、閉じると入力した内容が消える */
function CommentDialog({ modal }: { modal?: boolean }) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [comment, setComment] = useState("");
  const name = modal === false ? "メモ" : "コメント";
  return (
    <div className="row">
      <Dialog.Root initialFocusTo={inputRef} unmountOnExit modal={modal}>
        <Dialog.Trigger asChild>
          <Button emphasis="outline">{name}を追加</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.CloseButton />
          <Dialog.Title>{name}を追加</Dialog.Title>
          <Dialog.Context>
            {({ setOpen }) => (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  setComment(String(new FormData(event.currentTarget).get("comment")));
                  setOpen(false);
                }}
              >
                <Dialog.Body className="stretch">
                  <Field.Root>
                    <Field.Label>{name}の内容</Field.Label>
                    <Field.Textarea ref={inputRef} name="comment" defaultValue="確認しました。" />
                  </Field.Root>
                  <Field.Root>
                    <Field.Label>{name}の公開範囲</Field.Label>
                    <Select.Root collection={visibilities} defaultValue={["all"]}>
                      <Select.Trigger>
                        <Select.ValueText />
                        <Select.Indicator />
                      </Select.Trigger>
                      <Select.Content>
                        {visibilities.items.map((item) => (
                          <Select.Item key={item.value} item={item}>
                            {item.label}
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Root>
                  </Field.Root>
                </Dialog.Body>
                <Dialog.Footer>
                  <Button type="submit">追加</Button>
                </Dialog.Footer>
              </form>
            )}
          </Dialog.Context>
        </Dialog.Content>
      </Dialog.Root>
      <span data-testid={name}>{comment}</span>
    </div>
  );
}

/** 削除に成功すると先に Dialog が閉じ、一覧を取得し直してから行が消える */
function SlowList() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [names, setNames] = useState(["サンプル商事", "サンプル物流", "サンプル製作所"]);
  return (
    <div>
      <h4 ref={headingRef} tabIndex={-1} className="flush">
        取引先
      </h4>
      {/* フォーカスできる要素の中にボタンがあると、Safari はクリックでこの要素にフォーカスを置く */}
      <ul tabIndex={-1} data-testid="slow-list">
        {names.map((name) => (
          <li key={name}>
            {name}
            <Dialog.Root role="alertdialog" returnFocusTo={headingRef}>
              <Dialog.Trigger asChild>
                <Button size="sm" emphasis="ghost" aria-label={`${name}を削除`}>
                  削除
                </Button>
              </Dialog.Trigger>
              <Dialog.Content>
                <Dialog.Title>{name}を削除しますか？</Dialog.Title>
                <Dialog.Footer>
                  <Dialog.CloseTrigger asChild>
                    <Button emphasis="outline">キャンセル</Button>
                  </Dialog.CloseTrigger>
                  <Dialog.CloseTrigger asChild>
                    <Button
                      tone="danger"
                      onClick={() =>
                        setTimeout(
                          () => setNames((all) => all.filter((other) => other !== name)),
                          500,
                        )
                      }
                    >
                      削除する
                    </Button>
                  </Dialog.CloseTrigger>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Root>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Dialog.Trigger を使わずに開く。開いている間だけ描画する */
function OpenOnly() {
  const [isOpen, setIsOpen] = useState(false);
  const [isInnerOpen, setIsInnerOpen] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [statusAnchor, setStatusAnchor] = useState<HTMLElement | null>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const [hasRow, setHasRow] = useState(true);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const open = () => setIsOpen(true);
  return (
    // data-focused は、React の onFocus が呼ばれたかを検査で確かめるため
    <div
      className="stack"
      data-testid="open-only"
      onFocus={(event) => {
        event.currentTarget.dataset.focused =
          event.target.textContent || event.target.ariaLabel || "";
      }}
    >
      <h4 ref={headingRef} tabIndex={-1} className="flush">
        請求書
      </h4>
      <div className="row">
        <Button emphasis="outline" onClick={open}>
          編集
        </Button>
        <Button emphasis="outline" onClick={() => setTimeout(open, 800)}>
          取得してから編集
        </Button>
        {hasRow && (
          <Button
            emphasis="outline"
            onClick={() => {
              open();
              setHasRow(false);
            }}
          >
            編集すると消える行
          </Button>
        )}
        <Menu.Root onSelect={open}>
          <Menu.Trigger asChild>
            <Button emphasis="outline">操作</Button>
          </Menu.Trigger>
          <Menu.Content>
            <Menu.Item value="edit">メニューから編集</Menu.Item>
          </Menu.Content>
        </Menu.Root>
        <Popover.Root>
          <Popover.Trigger asChild>
            <Button emphasis="outline">請求書の詳細</Button>
          </Popover.Trigger>
          <Popover.Content aria-label="請求書の詳細">
            <Button onClick={open}>詳細から編集</Button>
          </Popover.Content>
        </Popover.Root>
        <Popover.Root open={isPopoverOpen} onOpenChange={({ open }) => setIsPopoverOpen(open)}>
          <Popover.Anchor>
            <Button emphasis="outline" onClick={() => setIsPopoverOpen(true)}>
              履歴
            </Button>
          </Popover.Anchor>
          <Popover.Content aria-label="履歴">
            <Button onClick={open}>履歴から編集</Button>
          </Popover.Content>
        </Popover.Root>
        <Button emphasis="outline" onClick={(event) => setStatusAnchor(event.currentTarget)}>
          承認の状況
        </Button>
        {statusAnchor && (
          <Popover.Root open anchor={statusAnchor} onOpenChange={() => setStatusAnchor(null)}>
            <Popover.Content aria-label="承認の状況">
              <Button onClick={() => setStatusAnchor(null)}>確認済みにする</Button>
            </Popover.Content>
          </Popover.Root>
        )}
      </div>
      <div className="fields">
        <Select
          items={["変更なし", "差し戻し"]}
          aria-label="請求書の処理"
          placeholder="選択してください"
          onValueChange={open}
        />
        <Combobox.Root collection={assignees} onValueChange={open}>
          <Combobox.Control>
            <Combobox.Input aria-label="請求書の担当者" />
            <Combobox.Trigger />
          </Combobox.Control>
          <Combobox.Content>
            {assignees.items.map((item) => (
              <Combobox.Item key={item} item={item}>
                {item}
              </Combobox.Item>
            ))}
          </Combobox.Content>
        </Combobox.Root>
      </div>
      <form
        className="row"
        onSubmit={(event) => {
          event.preventDefault();
          open();
        }}
      >
        <Field.Root>
          <Field.Label>請求書の番号</Field.Label>
          <Field.Input ref={numberRef} />
        </Field.Root>
        <Button type="submit" emphasis="outline">
          番号で開く
        </Button>
      </form>
      {isOpen && (
        <Dialog.Root open onOpenChange={() => setIsOpen(false)} returnFocusTo={headingRef}>
          <Dialog.Content>
            <Dialog.Title>請求書を編集</Dialog.Title>
            <Dialog.Footer>
              <Button emphasis="outline" onClick={() => setIsInnerOpen(true)}>
                担当者を変更
              </Button>
              <Button
                emphasis="outline"
                onClick={() => {
                  flushSync(() => setIsOpen(false));
                  numberRef.current?.focus();
                }}
              >
                番号を変更
              </Button>
              <Dialog.CloseTrigger asChild>
                <Button>完了</Button>
              </Dialog.CloseTrigger>
            </Dialog.Footer>
            <Dialog.Root open={isInnerOpen} onOpenChange={({ open }) => setIsInnerOpen(open)}>
              <Dialog.Content>
                <Dialog.Title>担当者を変更</Dialog.Title>
                <Dialog.Footer>
                  <Dialog.CloseTrigger asChild>
                    <Button>決定</Button>
                  </Dialog.CloseTrigger>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Root>
          </Dialog.Content>
        </Dialog.Root>
      )}
    </div>
  );
}

export function DialogFormSection() {
  return (
    <section id="dialog-form">
      <h2>Dialog の入力欄</h2>
      <Item title="initialFocusTo、unmountOnExit">
        <CommentDialog />
      </Item>
      <Item title="modal={false}">
        <CommentDialog modal={false} />
      </Item>
      <Item title="returnFocusTo（あとから消える行）">
        <SlowList />
      </Item>
      <Item title="open だけで開く">
        <OpenOnly />
      </Item>
    </section>
  );
}
