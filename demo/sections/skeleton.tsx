import { Avatar, Card, Heading, Skeleton, Table } from "@design-css/react";
import { Item } from "../item";

export function SkeletonSection() {
  return (
    <section id="skeleton">
      <h2>Skeleton</h2>
      <Item title="大きさと形">
        <div className="row">
          <Skeleton style={{ width: "10rem", height: "6rem" }} />
          <Skeleton style={{ width: "6rem", height: "2rem" }} />
          <Skeleton style={{ width: "2.5rem", height: "2.5rem", borderRadius: "50%" }} />
        </div>
      </Item>
      <Item title="文字の代わり">
        <div className="pairs">
          <div className="narrow">
            <Heading>承認待ちの申請</Heading>
            <p className="flush">申請した経費は、所属長の承認のあと、経理部が確認します。</p>
          </div>
          <div className="narrow" style={{ width: "100%" }}>
            <Heading aria-label="読み込み中">
              <Skeleton text style={{ width: "70%" }} />
            </Heading>
            <Skeleton text />
            <Skeleton text style={{ width: "60%" }} />
          </div>
        </div>
      </Item>
      <Item title="Card の中">
        <Card.Root aria-busy="true">
          <div className="row">
            <Skeleton style={{ width: "2.5rem", height: "2.5rem", borderRadius: "50%" }} />
            <div style={{ flex: 1 }}>
              <Skeleton text style={{ width: "8rem" }} />
              <Skeleton text style={{ width: "12rem" }} />
            </div>
          </div>
          <Skeleton style={{ height: "8rem" }} />
        </Card.Root>
      </Item>
      <Item title="Table の中">
        <Table.Root aria-label="請求書" aria-busy="true">
          <Table.Header>
            <Table.Row>
              <Table.Head>取引先</Table.Head>
              <Table.Head>担当者</Table.Head>
              <Table.Head align="end">金額</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row>
              <Table.Cell>株式会社サンプル商事</Table.Cell>
              <Table.Cell>
                <Avatar name="佐藤 花子" size="sm" />
              </Table.Cell>
              <Table.Cell align="end">¥128,000</Table.Cell>
            </Table.Row>
            {[1, 2].map((row) => (
              <Table.Row key={row}>
                <Table.Cell>
                  <Skeleton text style={{ width: "9rem" }} />
                </Table.Cell>
                <Table.Cell>
                  <Skeleton style={{ width: "1.5rem", height: "1.5rem", borderRadius: "50%" }} />
                </Table.Cell>
                <Table.Cell align="end">
                  <Skeleton text style={{ width: "4rem", marginInlineStart: "auto" }} />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Item>
    </section>
  );
}
