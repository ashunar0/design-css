// Button・Field・Dialog の見本
import { Button, Dialog, Field, Icon, IconButton, Input, Textarea } from "ui";
import { classes, initial, initialText, readOnly, useDirect, useRef, useState } from "lib";

const Search = () => (
  <svg viewBox="0 0 24 24">
    <circle cx="11" cy="11" r="8" />
  </svg>
);

function Buttons() {
  return (
    <div>
      <Button>標準</Button>
      <Button tone="danger" emphasis="outline" size="sm" type="submit" disabled>
        削除
      </Button>
      <Button loading>保存中</Button>
      <Button asChild emphasis="outline">
        <a href="/next">次へ</a>
      </Button>
      <Button asChild loading>
        <a href="/next">処理中のリンク</a>
      </Button>
      <Button asChild {...classes("slot")}>
        <a href="/next" {...classes("child")}>
          両方の class
        </a>
      </Button>
      <Button>
        <Icon size="sm">
          <Search />
        </Icon>
        検索
      </Button>
      <IconButton label="検索" round>
        <Icon>
          <Search />
        </Icon>
      </IconButton>
    </div>
  );
}

function Fields() {
  return (
    <div>
      <Field.Root>
        <Field.Label>名前</Field.Label>
        <Field.Input {...initial("山田")} />
        <Field.HelperText>全角で入力</Field.HelperText>
        <Field.ErrorText>表示しないエラー</Field.ErrorText>
      </Field.Root>
      <Field.Root id="mail" invalid required>
        <Field.Label>
          メール
          <Field.RequiredIndicator />
        </Field.Label>
        <Field.Input
          type="email"
          size="sm"
          icon={
            <Icon>
              <Search />
            </Icon>
          }
        />
        <Field.ErrorText>メールアドレスを入力してください</Field.ErrorText>
      </Field.Root>
      <Field.Root {...readOnly(true)} disabled>
        <Field.Label optional>備考</Field.Label>
        <Field.Textarea rows={3} {...initialText("変更できません")} />
      </Field.Root>
      <Field.Root {...readOnly(false)}>
        <Field.Label>読み取り専用ではない</Field.Label>
        <Field.Input />
      </Field.Root>
      <Input aria-label="単体" invalid {...readOnly(false)} icon={<Search />} />
      <Textarea aria-label="単体の複数行" size="lg" {...readOnly(true)} {...initialText("本文")} />
    </div>
  );
}

function Dialogs() {
  return (
    <div>
      <Dialog.Root>
        <Dialog.Trigger>素のボタンで開く</Dialog.Trigger>
        <Dialog.Content>
          <Dialog.CloseButton />
          <Dialog.Title>題名</Dialog.Title>
          <Dialog.Description>説明</Dialog.Description>
          <Dialog.Body>本文</Dialog.Body>
          <Dialog.Footer>
            <Dialog.CloseTrigger asChild>
              <Button>閉じる</Button>
            </Dialog.CloseTrigger>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>
      <Dialog.Root id="delete" role="alertdialog" modal={false} unmountOnExit>
        <Dialog.Trigger asChild>
          <Button>削除</Button>
        </Dialog.Trigger>
        <Dialog.Content aria-label="削除の確認">中身</Dialog.Content>
      </Dialog.Root>
    </div>
  );
}

/** HTML を比べる見本 */
export const markup = { Buttons, Fields, Dialogs };

function Comment({ modal }) {
  const inputRef = useRef(null);
  const [comment, setComment] = useState("");
  const name = modal === false ? "メモ" : "コメント";
  return (
    <div>
      <Dialog.Root initialFocusTo={inputRef} unmountOnExit modal={modal}>
        <Dialog.Trigger asChild>
          <Button>{name}を追加</Button>
        </Dialog.Trigger>
        <Dialog.Content data-testid={`${name}の Dialog`}>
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
                <Field.Root>
                  <Field.Label>{name}の内容</Field.Label>
                  <Field.Textarea
                    ref={inputRef}
                    name="comment"
                    {...initialText("確認しました。")}
                  />
                </Field.Root>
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

function SlowList() {
  const headingRef = useRef(null);
  const [names, setNames] = useState(["商事", "物流", "製作所"]);
  return (
    <div>
      <h4 ref={headingRef} tabIndex={-1}>
        取引先
      </h4>
      <ul tabIndex={-1}>
        {names.map((name) => (
          <li key={name}>
            {name}
            <Dialog.Root role="alertdialog" returnFocusTo={headingRef}>
              <Dialog.Trigger asChild>
                <Button aria-label={`${name}を削除`}>削除</Button>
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

function Press() {
  const [counts, setCounts] = useState({});
  const count = (name) => () => setCounts((all) => ({ ...all, [name]: (all[name] ?? 0) + 1 }));
  return (
    <section>
      <Button onClick={count("計算")}>計算する</Button>
      <Button asChild>
        <a
          href="#press"
          onClick={(event) => {
            event.preventDefault();
            count("リンク")();
          }}
        >
          リンクの形のボタン
        </a>
      </Button>
      <Button loading onClick={count("処理中")}>
        処理中のボタン
      </Button>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          count("送信")();
        }}
      >
        <Textarea aria-label="長押しの備考" />
        <Button type="submit">長押しで送信</Button>
      </form>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button>実行の確認</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <button type="button" onClick={count("素のボタン")}>
            素のボタンで実行する
          </button>
          <Dialog.Title>実行しますか？</Dialog.Title>
          <Dialog.CloseTrigger>閉じて戻る</Dialog.CloseTrigger>
        </Dialog.Content>
      </Dialog.Root>
      <Dialog.Root>
        <Dialog.Trigger asChild>
          <Button>名前の入力</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Title>名前を入力</Dialog.Title>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              count("Dialog の送信")();
            }}
          >
            <Input aria-label="長押しの名前" />
          </form>
        </Dialog.Content>
      </Dialog.Root>
      <output data-testid="counts">{JSON.stringify(counts)}</output>
    </section>
  );
}

/** 使う側が値を持つ場合。後ろに要素を置くのは、Hono が要素を入れ直す条件に合わせるため */
function Controlled() {
  const [open, setOpen] = useState(false);
  const [refused, setRefused] = useState(0);
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  return (
    <section>
      <Button onClick={() => setOpen(true)}>値で開く</Button>
      <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Dialog.Content>
          <Dialog.Title>値で開閉する Dialog</Dialog.Title>
          <Field.Root invalid={invalid}>
            <Field.Label>件名</Field.Label>
            <Field.Input value={text} onChange={(event) => setText(event.currentTarget.value)} />
            <Field.HelperText>補足</Field.HelperText>
            <Field.ErrorText>件名を入力してください</Field.ErrorText>
          </Field.Root>
          <Button onClick={() => setInvalid(text === "")}>確認する</Button>
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button>内側を開く</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>内側の Dialog</Dialog.Title>
              <button type="button">内側のボタン</button>
            </Dialog.Content>
          </Dialog.Root>
        </Dialog.Content>
      </Dialog.Root>
      <Dialog.Root open onOpenChange={() => setRefused((count) => count + 1)} modal={false}>
        <Dialog.Content>
          <Dialog.Title>閉じるのを断る Dialog</Dialog.Title>
          <Dialog.CloseTrigger>断られる</Dialog.CloseTrigger>
        </Dialog.Content>
      </Dialog.Root>
      <output data-testid="refused">{refused}</output>
      <Input aria-label="変更を断る入力欄" value="abc" onChange={() => {}} />
    </section>
  );
}

/** 複数の要素を返し、後ろに別の要素が続く。hono 5.0.3 は、描き直すたびに要素を入れ直す */
function Pair() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  return (
    <>
      <Button onClick={() => setOpen(true)}>並びの中で開く</Button>
      <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Dialog.Content>
          <Dialog.Title>並びの中の Dialog</Dialog.Title>
          <Input
            aria-label="並びの中の入力欄"
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
          />
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
const Siblings = () => (
  <main>
    <Pair />
    <p>後ろの要素</p>
  </main>
);

function Behavior() {
  return (
    <main>
      <Comment />
      <Comment modal={false} />
      <SlowList />
      <Press />
    </main>
  );
}

/** 操作を確かめる画面 */
/** Hono では、signal をそのまま渡す */
function Direct() {
  const [open, setOpen] = useDirect(false);
  const [draft, setDraft] = useDirect(false);
  return (
    <main>
      <Dialog.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
        <Dialog.Trigger asChild>
          <Button>詳細を表示</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.CloseButton />
          <Dialog.Title>詳細</Dialog.Title>
          <Input aria-label="メモ" />
        </Dialog.Content>
      </Dialog.Root>
      <button onClick={() => setOpen(true)}>外から開く</button>
      <Locked />
      <Dialog.Root open={draft} onOpenChange={(details) => setDraft(details.open)} unmountOnExit>
        <Dialog.Content>
          <Dialog.Title>下書き</Dialog.Title>
          <Input aria-label="件名" />
          <Dialog.Context>
            {({ open, setOpen }) => (
              <button onClick={() => setOpen(false)}>{open ? "破棄" : "破棄済み"}</button>
            )}
          </Dialog.Context>
        </Dialog.Content>
      </Dialog.Root>
      <button onClick={() => setDraft(true)}>下書きを作成</button>
    </main>
  );
}

/** 閉じるのを断る */
function Locked() {
  const [open, setOpen] = useDirect(false);
  const [refused, setRefused] = useState(0);
  return (
    <div>
      <Dialog.Root open={open} onOpenChange={() => setRefused((count) => count + 1)}>
        <Dialog.Content>
          <Dialog.Title>送信中</Dialog.Title>
          <button onClick={() => setOpen(false)}>中断</button>
          <form method="dialog">
            <button>ブラウザが閉じる</button>
          </form>
        </Dialog.Content>
      </Dialog.Root>
      <button onClick={() => setOpen(true)}>送信</button>
      <output data-testid="locked">{refused}</output>
    </div>
  );
}

export const scenes = { Behavior, Controlled, Siblings, Direct };
