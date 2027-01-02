import { useState } from "react";
import { Button, Card, Dialog, Icon, ToggleGroup, type ToggleSize } from "@design-css/react";
import { check, more, search } from "../icons";
import { Item } from "../item";

const days = ["月", "火", "水", "木", "金", "土", "日"];
const sizes: ToggleSize[] = ["xs", "sm", "md", "lg"];
const departments = ["経理部", "人事部", "情報システム部", "営業部（東日本）", "営業部（西日本）"];

function Controlled() {
  const [value, setValue] = useState(["月", "火"]);
  return (
    <>
      <ToggleGroup.Root
        aria-label="曜日"
        multiple
        value={value}
        onValueChange={(details) => setValue(details.value)}
      >
        {days.map((day) => (
          <ToggleGroup.Item key={day} value={day}>
            {day}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
      <p className="note">値: {JSON.stringify(value)}</p>
    </>
  );
}

const Departments = ({ label }: { label: string }) => (
  <ToggleGroup.Root aria-label={label} multiple defaultValue={["経理部", "営業部（東日本）"]}>
    {departments.map((name) => (
      <ToggleGroup.Item key={name} value={name}>
        {name}
      </ToggleGroup.Item>
    ))}
  </ToggleGroup.Root>
);

export function ToggleGroupSection() {
  return (
    <section id="toggle-group">
      <h2>ToggleGroup</h2>
      <Item title="標準（1 つだけ）">
        <ToggleGroup.Root aria-label="絞り込み" defaultValue={["mine"]}>
          <ToggleGroup.Item value="mine">自分の申請</ToggleGroup.Item>
          <ToggleGroup.Item value="waiting">承認待ち</ToggleGroup.Item>
          <ToggleGroup.Item value="late">期限切れ</ToggleGroup.Item>
        </ToggleGroup.Root>
      </Item>
      <Item title="multiple">
        <div className="stretch">
          <Controlled />
        </div>
      </Item>
      <Item title="size: xs / sm / md / lg">
        <div className="stretch">
          {sizes.map((size) => (
            <div className="row" key={size}>
              <ToggleGroup.Root aria-label={`操作（${size}）`} size={size} defaultValue={["b"]}>
                <ToggleGroup.Item value="a">左</ToggleGroup.Item>
                <ToggleGroup.Item value="b">中央</ToggleGroup.Item>
                <ToggleGroup.Item value="c" label="その他">
                  <Icon>{more}</Icon>
                </ToggleGroup.Item>
              </ToggleGroup.Root>
              <ToggleGroup.Root
                aria-label={`アイコン（${size}）`}
                size={size}
                multiple
                defaultValue={["a", "b"]}
              >
                <ToggleGroup.Item value="a" label="確認">
                  <Icon>{check}</Icon>
                </ToggleGroup.Item>
                <ToggleGroup.Item value="b" label="検索">
                  <Icon>{search}</Icon>
                </ToggleGroup.Item>
                <ToggleGroup.Item value="c" label="その他">
                  <Icon>{more}</Icon>
                </ToggleGroup.Item>
              </ToggleGroup.Root>
              <Button size={size} emphasis="outline">
                ボタン
              </Button>
            </div>
          ))}
        </div>
      </Item>
      <Item title="無効">
        <div className="row">
          <ToggleGroup.Root aria-label="無効" disabled defaultValue={["a"]}>
            <ToggleGroup.Item value="a">オン</ToggleGroup.Item>
            <ToggleGroup.Item value="b">オフ</ToggleGroup.Item>
          </ToggleGroup.Root>
          <ToggleGroup.Root aria-label="一部が無効" defaultValue={["a"]}>
            <ToggleGroup.Item value="a">オン</ToggleGroup.Item>
            <ToggleGroup.Item value="b" disabled>
              無効
            </ToggleGroup.Item>
            <ToggleGroup.Item value="c">オフ</ToggleGroup.Item>
          </ToggleGroup.Root>
        </div>
      </Item>
      <Item title="Card と Dialog の中（折り返し）">
        <div className="stretch">
          <Card.Root>
            <Departments label="部署（Card）" />
          </Card.Root>
          <div className="row">
            <Dialog.Root>
              <Dialog.Trigger asChild>
                <Button emphasis="outline">部署を選択</Button>
              </Dialog.Trigger>
              <Dialog.Content>
                <Dialog.CloseButton />
                <Dialog.Title>部署の選択</Dialog.Title>
                <Dialog.Body>
                  <Departments label="部署（Dialog）" />
                </Dialog.Body>
              </Dialog.Content>
            </Dialog.Root>
          </div>
        </div>
      </Item>
    </section>
  );
}
