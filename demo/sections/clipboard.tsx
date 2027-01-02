import {
  Button,
  Card,
  Clipboard,
  Dialog,
  Field,
  Table,
  Tooltip,
  type ButtonSize,
} from "@design-css/react";
import { Item } from "../item";

const url = "https://example.com/invite/2026-expense-approval-route-for-the-tokyo-office";
const sizes: ButtonSize[] = ["xs", "sm", "md", "lg", "xl"];

function ShareUrl() {
  return (
    <Field.Root>
      <Field.Label>共有リンク</Field.Label>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <Field.Input readOnly defaultValue={url} />
        <Clipboard value={url} label="共有リンクをコピー" emphasis="outline" />
      </div>
    </Field.Root>
  );
}

export function ClipboardSection() {
  return (
    <section id="clipboard">
      <h2>Clipboard</h2>
      <Item title="アイコンだけ">
        <div className="row">
          {sizes.map((size) => (
            <Clipboard key={size} size={size} value={size} label={`${size} をコピー`} />
          ))}
          <Clipboard value="outline" label="outline をコピー" emphasis="outline" />
          <Clipboard value="disabled" label="無効" disabled />
        </div>
      </Item>
      <Item title="文字あり">
        <div className="row">
          <Clipboard value={url}>リンクをコピー</Clipboard>
          <Clipboard value={url} emphasis="outline">
            リンクをコピー
          </Clipboard>
          <Clipboard value={url} emphasis="ghost" size="xs">
            リンクをコピー
          </Clipboard>
        </div>
      </Item>
      <Item title="Tooltip 付き">
        <div className="row">
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <Clipboard value="EX-1042" label="申請番号をコピー" />
            </Tooltip.Trigger>
            <Tooltip.Content>申請番号をコピー</Tooltip.Content>
          </Tooltip.Root>
        </div>
      </Item>
      <Item title="文の中">
        <p className="flush narrow">
          申請番号は EX-1042 <Clipboard value="EX-1042" label="番号をコピー" size="xs" /> です。
        </p>
      </Item>
      <Item title="Card の中">
        <Card.Root>
          <ShareUrl />
        </Card.Root>
      </Item>
      <Item title="Table の中">
        <Table.Root aria-label="API キー">
          <Table.Body>
            {["key_live_8fj2k1", "key_test_0a93mz"].map((key) => (
              <Table.Row key={key}>
                <Table.Cell>{key}</Table.Cell>
                <Table.Cell align="end">
                  <Clipboard value={key} label={`${key} をコピー`} size="sm" />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Item>
      <Item title="Dialog の中">
        <div className="row">
          <Dialog.Root>
            <Dialog.Trigger asChild>
              <Button emphasis="outline">招待リンクを発行</Button>
            </Dialog.Trigger>
            <Dialog.Content>
              <Dialog.CloseButton />
              <Dialog.Title>招待リンク</Dialog.Title>
              <Dialog.Body>
                <ShareUrl />
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Item>
    </section>
  );
}
