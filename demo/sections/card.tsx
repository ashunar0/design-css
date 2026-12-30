import { Button, Card } from "@design-css/react";
import { Item } from "../item";

function Sample({ elevated }: { elevated?: boolean }) {
  return (
    <Card.Root elevated={elevated}>
      <Card.Header>
        <Card.Title>請求書の自動送信</Card.Title>
        <Card.Description>毎月 1 日に、取引先へメールで送信します。</Card.Description>
      </Card.Header>
      <Card.Body>次回の送信日は 2027/01/01 です。</Card.Body>
      <Card.Footer>
        <Button emphasis="outline">停止</Button>
        <Button>設定を変更</Button>
      </Card.Footer>
    </Card.Root>
  );
}

export function CardSection() {
  return (
    <section id="card">
      <h2>Card</h2>
      <Item title="標準">
        <Sample />
      </Item>
      <Item title="elevated">
        <Sample elevated />
      </Item>
      <Item title="Root だけ">
        <Card.Root>お知らせはありません。</Card.Root>
      </Item>
      <Item title="見出しのレベル">
        <Card.Root>
          <Card.Title asChild>
            <h4>今月の売上</h4>
          </Card.Title>
          <Card.Body>¥1,406,800</Card.Body>
        </Card.Root>
      </Item>
    </section>
  );
}
