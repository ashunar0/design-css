// Alert の短い書き方
import { Alert } from "#ui/alert";
import { expect, test } from "vitest";
import { withoutIds } from "../html/parse";

test("短い書き方は、組み立てる書き方と同じ HTML になる", () => {
  const actions = <button type="button">確認</button>;
  const Short = () => (
    <div>
      <Alert tone="danger" role="alert">
        保存に失敗しました。
      </Alert>
      <Alert tone="warning" title="期限切れ" icon={false} actions={actions}>
        3 件あります。
      </Alert>
    </div>
  );
  const Composed = () => (
    <div>
      <Alert.Root tone="danger" role="alert">
        <Alert.Icon />
        <Alert.Description>保存に失敗しました。</Alert.Description>
      </Alert.Root>
      <Alert.Root tone="warning">
        <Alert.Title>期限切れ</Alert.Title>
        <Alert.Description>3 件あります。</Alert.Description>
        <Alert.Actions>{actions}</Alert.Actions>
      </Alert.Root>
    </div>
  );
  expect(withoutIds(Short)).toBe(withoutIds(Composed));
});
