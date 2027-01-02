import { useState } from "react";
import {
  Button,
  Card,
  Icon,
  IconButton,
  Toggle,
  Tooltip,
  type ToggleSize,
} from "@design-css/react";
import { check, search } from "../icons";
import { Item } from "../item";

const sizes: ToggleSize[] = ["xs", "sm", "md", "lg"];

function Controlled() {
  const [pressed, setPressed] = useState(true);
  return (
    <Toggle pressed={pressed} onPressedChange={(details) => setPressed(details.pressed)}>
      {pressed ? "フィルターを表示中" : "フィルター"}
    </Toggle>
  );
}

export function ToggleSection() {
  return (
    <section id="toggle">
      <h2>Toggle</h2>
      <Item title="オフ / オン">
        <div className="row">
          <Toggle>自分の申請</Toggle>
          <Toggle defaultPressed>自分の申請</Toggle>
          <Toggle>
            <Icon>{search}</Icon>検索条件
          </Toggle>
          <Toggle defaultPressed>
            <Icon>{search}</Icon>検索条件
          </Toggle>
          <Controlled />
        </div>
      </Item>
      <Item title="size: xs / sm / md / lg（Button と並べる）">
        <div className="stretch">
          {sizes.map((size) => (
            <div className="row" key={size}>
              <Toggle size={size}>オフ</Toggle>
              <Toggle size={size} defaultPressed>
                オン
              </Toggle>
              <Button size={size} emphasis="outline">
                ボタン
              </Button>
              <Toggle size={size} label={`検索（${size}）`}>
                <Icon>{search}</Icon>
              </Toggle>
              <Toggle size={size} label={`確認（${size}）`} defaultPressed>
                <Icon>{check}</Icon>
              </Toggle>
              <IconButton size={size} label={`検索（${size}）`} emphasis="outline">
                <Icon>{search}</Icon>
              </IconButton>
            </div>
          ))}
        </div>
      </Item>
      <Item title="無効">
        <div className="row">
          <Toggle disabled>オフ</Toggle>
          <Toggle disabled defaultPressed>
            オン
          </Toggle>
        </div>
      </Item>
      <Item title="Tooltip と Card の中">
        <Card.Root>
          <div className="row">
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <Toggle label="承認待ちだけを表示" defaultPressed>
                  <Icon>{check}</Icon>
                </Toggle>
              </Tooltip.Trigger>
              <Tooltip.Content>承認待ちだけを表示</Tooltip.Content>
            </Tooltip.Root>
            <Toggle>
              <span>取り消した申請と、ほかの担当者に引き継いだ申請も含める</span>
            </Toggle>
          </div>
        </Card.Root>
      </Item>
    </section>
  );
}
