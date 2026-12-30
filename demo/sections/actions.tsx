import { Actions, Button } from "@design-css/react";
import { Item } from "../item";

export function ActionsSection() {
  return (
    <section id="actions">
      <h2>Actions</h2>
      {([undefined, "start", "between"] as const).map((align) => (
        <Item key={align ?? "end"} title={align ? `align="${align}"` : "標準（右寄せ）"}>
          <Actions align={align}>
            <Button emphasis="outline">キャンセル</Button>
            <Button>保存</Button>
          </Actions>
        </Item>
      ))}
      <Item title="折り返し">
        <Actions>
          <Button emphasis="outline">キャンセル</Button>
          <Button emphasis="outline">下書きとして保存</Button>
          <Button>保存して取引先に送信</Button>
        </Actions>
      </Item>
    </section>
  );
}
