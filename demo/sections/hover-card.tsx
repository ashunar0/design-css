import { Avatar, Button, Card, Dialog, HoverCard, Link, Table } from "@design-css/react";
import { Item } from "../item";

function Member({ name, team, mail }: { name: string; team: string; mail: string }) {
  return (
    <HoverCard.Root positioning={{ placement: "bottom-start" }}>
      <HoverCard.Trigger asChild>
        <Link href="#hover-card">{name}</Link>
      </HoverCard.Trigger>
      <HoverCard.Content aria-label={`${name}の情報`}>
        <div className="row">
          <Avatar name={name} />
          <div>
            <strong>{name}</strong>
            <div>{team}</div>
          </div>
        </div>
        <Link href={`mailto:${mail}`}>{mail}</Link>
      </HoverCard.Content>
    </HoverCard.Root>
  );
}

const SATO = { name: "佐藤 花子", team: "経理部 経費精算チーム", mail: "sato@example.com" };
const LONG = {
  name: "アレクサンドラ・コンスタンティノープル",
  team: "グローバルコーポレート本部 経営企画部 内部統制推進グループ 第二チーム",
  mail: "alexandra.konstantinopoulos.internal-control@example.com",
};

export function HoverCardSection() {
  return (
    <section id="hover-card">
      <h2>HoverCard</h2>
      <Item title="一覧の担当者">
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>申請</Table.Head>
              <Table.Head>担当者</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            <Table.Row>
              <Table.Cell>交通費 12 月分</Table.Cell>
              <Table.Cell>
                <Member {...SATO} />
              </Table.Cell>
            </Table.Row>
            <Table.Row>
              <Table.Cell>備品の購入</Table.Cell>
              <Table.Cell>
                <Member {...LONG} />
              </Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Root>
      </Item>
      <Item title="Card の中">
        <Card.Root>
          <Card.Title>承認者</Card.Title>
          <Member {...SATO} />
        </Card.Root>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">承認者を表示</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>承認者</Dialog.Title>
              <Dialog.Body>
                <Member {...SATO} />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
    </section>
  );
}
