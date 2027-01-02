import { Button, Card, Dialog, Empty, Icon } from "@design-css/react";
import { search } from "../icons";
import { Item } from "../item";

export function EmptySection() {
  return (
    <section id="empty">
      <h2>Empty</h2>
      <Item title="標準">
        <Empty.Root>
          <Empty.Icon>
            <Icon>{search}</Icon>
          </Empty.Icon>
          <Empty.Title>該当する請求書がありません</Empty.Title>
          <Empty.Description>検索条件を変更してください。</Empty.Description>
          <Empty.Actions>
            <Button emphasis="outline">条件をクリア</Button>
            <Button>新規作成</Button>
          </Empty.Actions>
        </Empty.Root>
      </Item>
      <Item title="見出しだけ">
        <Empty.Root>
          <Empty.Title>通知はありません</Empty.Title>
        </Empty.Root>
      </Item>
      <Item title="長い文字">
        <Empty.Root>
          <Empty.Icon>
            <Icon>{search}</Icon>
          </Empty.Icon>
          <Empty.Title>
            「2026-expense-approval-route-for-the-tokyo-office-and-the-osaka-branch-office-final-version」に該当する経費申請がありません
          </Empty.Title>
          <Empty.Description>
            申請者、申請日、承認の状態を組み合わせて検索しています。削除された申請と、閲覧の権限がない部署の申請は表示されません。
          </Empty.Description>
          <Empty.Actions>
            <Button emphasis="outline">検索条件をすべてクリア</Button>
            <Button emphasis="outline">削除された申請を表示</Button>
            <Button>経費申請を新規作成</Button>
          </Empty.Actions>
        </Empty.Root>
      </Item>
      <Item title="Card の中（plain）">
        <Card.Root>
          <Card.Header>
            <Card.Title>添付ファイル</Card.Title>
          </Card.Header>
          <Empty.Root emphasis="plain">
            <Empty.Icon>
              <Icon>{search}</Icon>
            </Empty.Icon>
            <Empty.Title asChild>
              <h4>添付ファイルはありません</h4>
            </Empty.Title>
            <Empty.Actions>
              <Button emphasis="outline">ファイルを追加</Button>
            </Empty.Actions>
          </Empty.Root>
        </Card.Root>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">履歴を表示</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.CloseButton />
              <Dialog.Title>変更履歴</Dialog.Title>
              <Dialog.Body>
                <Empty.Root>
                  <Empty.Title asChild>
                    <h3>変更履歴はありません</h3>
                  </Empty.Title>
                  <Empty.Description>請求書を変更すると表示されます。</Empty.Description>
                </Empty.Root>
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
    </section>
  );
}
