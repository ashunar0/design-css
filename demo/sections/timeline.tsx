import { Timeline } from "@design-css/react";
import { Item } from "../item";

export function TimelineSection() {
  return (
    <section id="timeline">
      <h2>Timeline</h2>
      <Item title="標準">
        <Timeline data-testid="timeline">
          <Timeline.Item state="done">
            申請
            <div className="note">佐藤 花子・12月24日 10:12</div>
          </Timeline.Item>
          <Timeline.Item state="done">
            部署承認（承認済み）
            <div className="note">鈴木 一郎・12月25日 9:40</div>
          </Timeline.Item>
          <Timeline.Item state="current">
            経理承認（承認待ち）
            <div className="note">高橋 健</div>
          </Timeline.Item>
          <Timeline.Item>振込（未着手）</Timeline.Item>
        </Timeline>
      </Item>
      <Item title="差し戻しと狭い幅">
        <Timeline className="narrow" aria-label="差し戻された申請の承認経路">
          <Timeline.Item state="done">申請</Timeline.Item>
          <Timeline.Item state="rejected">
            部署承認（差し戻し）
            <div className="note">
              領収書の宛名が会社名と異なります。発行元に再発行を依頼し、差し替えてください。
            </div>
          </Timeline.Item>
          <Timeline.Item>経理承認（未着手）</Timeline.Item>
        </Timeline>
      </Item>
    </section>
  );
}
