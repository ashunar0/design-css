import type { CSSProperties } from "react";
import { Avatar, Badge, DescriptionList } from "@design-css/react";
import { Item } from "../item";

export function DescriptionListSection() {
  return (
    <section id="description-list">
      <h2>DescriptionList</h2>
      <Item title="標準">
        <DescriptionList data-testid="description-list">
          <DescriptionList.Item term="申請番号">EX-1042</DescriptionList.Item>
          <DescriptionList.Item term="状態" align="center">
            <Badge tone="warning">承認待ち</Badge>
          </DescriptionList.Item>
          <DescriptionList.Item term="申請者" align="center">
            <div className="row">
              <Avatar name="佐藤 花子" size="xs" />
              佐藤 花子
            </div>
          </DescriptionList.Item>
          <DescriptionList.Item term="備考">
            大阪の取引先を訪問した際の交通費です。往復の新幹線と、駅から取引先までのタクシー代を含みます。領収書は、経理部に原本を提出しました。
          </DescriptionList.Item>
        </DescriptionList>
      </Item>
      <Item title="狭い幅と長い文字">
        <DescriptionList
          data-testid="description-list-narrow"
          className="narrow"
          style={{ "--ui-description-list-term-width": "5rem" } as CSSProperties}
        >
          <DescriptionList.Item term="メール">
            keiri-shinsei-tantou.osaka-shisha@example.co.jp
          </DescriptionList.Item>
          <DescriptionList.Item term="適格請求書発行事業者の登録番号">
            T1234567890123
          </DescriptionList.Item>
        </DescriptionList>
      </Item>
    </section>
  );
}
