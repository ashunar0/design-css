import { useState } from "react";
import { Button, Field, PasswordInput } from "@design-css/react";
import { Item } from "../item";

function LoginForm() {
  const [result, setResult] = useState("");
  return (
    <form
      className="stretch"
      onSubmit={(event) => {
        event.preventDefault();
        setResult(String(new FormData(event.currentTarget).get("password")));
      }}
    >
      <Field.Root required>
        <Field.Label>ログイン用のパスワード</Field.Label>
        <PasswordInput name="password" />
      </Field.Root>
      <div className="row">
        <Button type="submit">ログイン</Button>
        <Button type="reset" emphasis="outline">
          リセット
        </Button>
        {result}
      </div>
    </form>
  );
}

export function PasswordInputSection() {
  return (
    <section id="password-input">
      <h2>PasswordInput</h2>
      <Item title="size">
        <div className="stretch">
          {(["xs", "sm", "md", "lg"] as const).map((size) => (
            <PasswordInput
              key={size}
              size={size}
              aria-label={`パスワード（${size}）`}
              defaultValue="hunter2hunter2"
            />
          ))}
        </div>
      </Item>
      <Item title="状態">
        <div className="stretch">
          <PasswordInput aria-label="パスワード（未入力）" placeholder="8 文字以上" />
          <PasswordInput aria-label="パスワード（無効）" disabled defaultValue="hunter2hunter2" />
          <PasswordInput
            aria-label="パスワード（読み取り専用）"
            readOnly
            defaultValue="hunter2hunter2"
          />
          <PasswordInput aria-label="パスワード（エラー）" invalid defaultValue="hunter2" />
        </div>
      </Item>
      <Item title="Field">
        <Field.Root invalid required>
          <Field.Label>新しいパスワード</Field.Label>
          <PasswordInput autoComplete="new-password" defaultValue="hunter2" />
          <Field.HelperText>英字と数字を含めてください。</Field.HelperText>
          <Field.ErrorText>8 文字以上で入力してください。</Field.ErrorText>
        </Field.Root>
      </Item>
      <Item title="フォーム">
        <LoginForm />
      </Item>
      <Item title="flushed">
        <div className="stretch">
          <PasswordInput flushed aria-label="下線のパスワード" defaultValue="hunter2hunter2" />
          <PasswordInput
            flushed
            disabled
            aria-label="下線のパスワード（無効）"
            defaultValue="hunter2hunter2"
          />
          <PasswordInput
            flushed
            readOnly
            aria-label="下線のパスワード（読み取り専用）"
            defaultValue="hunter2hunter2"
          />
          <PasswordInput
            flushed
            invalid
            aria-label="下線のパスワード（エラー）"
            defaultValue="hunter2"
          />
        </div>
      </Item>
    </section>
  );
}
