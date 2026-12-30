import { useState } from "react";
import { Button, Progress, Table } from "@design-css/react";
import { Item } from "../item";

const share = [
  { name: "営業部", ratio: 58.2 },
  { name: "開発部", ratio: 18.7 },
  { name: "情報システム部", ratio: 1.1 },
];

function Upload() {
  const [done, setDone] = useState(3);
  return (
    <>
      <Progress.Root value={done} max={10}>
        <Progress.Label>請求書の取り込み</Progress.Label>
        <Progress.ValueText>{done} / 10 件</Progress.ValueText>
        <Progress.Track aria-valuetext={`10 件中 ${done} 件`}>
          <Progress.Range />
        </Progress.Track>
      </Progress.Root>
      <Button size="sm" onClick={() => setDone((n) => (n === 10 ? 0 : n + 1))}>
        1 件進める
      </Button>
    </>
  );
}

export function ProgressSection() {
  return (
    <section id="progress">
      <h2>Progress</h2>
      <Item title="label と数字">
        <div className="fields">
          <Progress label="明細を読み込み中" showValue value={40} />
          <Progress label="読み込み完了" showValue value={100} />
          <Progress label="開始前" showValue value={0} />
        </div>
      </Item>
      <Item title="終わりがわからない処理">
        <div className="fields">
          <Progress label="サーバーに接続中" showValue value={null} />
        </div>
      </Item>
      <Item title="label なし">
        <div className="fields">
          <Progress aria-label="添付ファイルの送信" value={70} />
        </div>
      </Item>
      <Item title="組み立てる書き方">
        <div className="fields">
          <Upload />
        </div>
      </Item>
      <Item title="範囲の外の値">
        <div className="fields">
          <Progress label="120 / 100" showValue value={120} />
          <Progress label="0 件中 0 件" showValue value={0 / 0} max={0} />
        </div>
      </Item>
      <Item title="表の中">
        <Table.Root>
          <Table.Header>
            <Table.Row>
              <Table.Head>部署</Table.Head>
              <Table.Head>構成比</Table.Head>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {share.map(({ name, ratio }) => (
              <Table.Row key={name}>
                <Table.Cell>{name}</Table.Cell>
                <Table.Cell>
                  <Progress
                    aria-label={`${name}の構成比`}
                    showValue
                    value={ratio}
                    formatOptions={{ minimumFractionDigits: 1 }}
                  />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Item>
    </section>
  );
}
