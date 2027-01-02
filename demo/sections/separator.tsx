import { Button, Card, Link, Separator } from "@design-css/react";
import { Item } from "../item";

export function SeparatorSection() {
  return (
    <section id="separator">
      <h2>Separator</h2>
      <Item title="横">
        <div className="stretch" style={{ gap: "0.75rem" }}>
          <p className="flush">申請した経費は、所属長の承認のあと、経理部が確認します。</p>
          <Separator />
          <p className="flush">締め日は毎月 25 日です。</p>
        </div>
      </Item>
      <Item title="縦">
        <div className="row">
          <Link href="#separator">利用規約</Link>
          <Separator orientation="vertical" />
          <Link href="#separator">プライバシーポリシー</Link>
          <Separator orientation="vertical" />
          <Link href="#separator">お問い合わせ</Link>
        </div>
      </Item>
      <Item title="ボタンの間">
        <div className="row">
          <Button emphasis="ghost">印刷</Button>
          <Button emphasis="ghost">CSV を出力</Button>
          <Separator orientation="vertical" />
          <Button emphasis="ghost" tone="danger">
            削除
          </Button>
        </div>
      </Item>
      <Item title="Card の中">
        <Card.Root>
          <Card.Body>小計 ¥1,278,909</Card.Body>
          <Separator />
          <Card.Body>合計 ¥1,406,800</Card.Body>
        </Card.Root>
      </Item>
    </section>
  );
}
