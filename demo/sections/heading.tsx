import { Actions, Badge, Button, Card, Heading } from "@design-css/react";
import { Item } from "../item";

export function HeadingSection() {
  return (
    <section id="heading">
      <h2>Heading</h2>
      <Item title="大きさ">
        <div className="stack">
          <Heading size="lg">経費申請（lg・h1）</Heading>
          <Heading>承認待ちの申請（標準・h2）</Heading>
          <Heading size="sm">営業部（sm・h3）</Heading>
        </div>
      </Item>
      <Item title="見出しのレベル">
        <div className="stack">
          <Heading size="sm" asChild>
            <h2>お知らせ（sm・h2）</h2>
          </Heading>
          <Heading size="sm" asChild>
            <h4>添付ファイル（sm・h4）</h4>
          </Heading>
        </div>
      </Item>
      <Item title="長い文字">
        <div className="stretch">
          <Heading size="lg">
            大阪支社の取引先を訪問した際の交通費と宿泊費、および会場の利用料に関する経費申請の内容確認
          </Heading>
          <Heading>
            適格請求書発行事業者の登録番号が確認できない取引先への支払いと、仕入税額控除の経過措置について
          </Heading>
          <Heading size="sm">
            2026-expense-approval-route-for-the-tokyo-office-and-the-osaka-branch-office-final-version.pdf
          </Heading>
        </div>
      </Item>
      <Item title="ボタンと横並び">
        <div className="heading-row">
          <Heading size="lg">2026 年 12 月分の経費申請の一覧</Heading>
          <Button>新規申請</Button>
        </div>
      </Item>
      <Item title="本文と Card">
        <div className="heading-page">
          <Heading size="lg">経費申請</Heading>
          <p className="flush">
            申請した経費は、所属長の承認のあと、経理部が確認します。締め日は毎月 25 日です。
          </p>
          <Heading>承認待ちの申請</Heading>
          <Card.Root>
            <Card.Header>
              <Card.Title>大阪支社との打ち合わせ</Card.Title>
              <Card.Description>2026 年 12 月 10 日に申請</Card.Description>
            </Card.Header>
            <Card.Body>往復の新幹線と、駅から取引先までのタクシー代です。</Card.Body>
            <Actions>
              <Button emphasis="outline">差し戻す</Button>
              <Button>承認</Button>
            </Actions>
          </Card.Root>
          <Heading size="sm">
            営業部 <Badge size="sm">3 件</Badge>
          </Heading>
          <p className="flush">領収書の添付がない申請が 1 件あります。</p>
        </div>
      </Item>
    </section>
  );
}
