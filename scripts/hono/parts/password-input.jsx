// PasswordInput の見本
import { Button, Field, PasswordInput } from "ui";
import { autoComplete, initial, readOnly, useRef, useState } from "lib";

function Markup() {
  return (
    <div>
      <PasswordInput aria-label="標準" size="sm" placeholder="8 文字以上" />
      <PasswordInput aria-label="無効" disabled {...initial("hunter2")} />
      <PasswordInput aria-label="読み取り専用" {...readOnly(true)} {...initial("hunter2")} />
      <PasswordInput aria-label="読み取り専用ではない" {...readOnly(false)} />
      <PasswordInput aria-label="エラー" invalid />
      <PasswordInput aria-label="文字で渡すエラー" aria-invalid="true" />
      <Field.Root invalid required id="new">
        <Field.Label>新しいパスワード</Field.Label>
        <PasswordInput {...autoComplete("new-password")} />
        <Field.HelperText>英字と数字を含めてください。</Field.HelperText>
        <Field.ErrorText>8 文字以上で入力してください。</Field.ErrorText>
      </Field.Root>
    </div>
  );
}

function Login() {
  const [result, setResult] = useState("");
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setResult(String(new FormData(event.currentTarget).get("password")));
        }}
      >
        <Field.Root>
          <Field.Label>パスワード</Field.Label>
          <PasswordInput name="password" ref={inputRef} />
        </Field.Root>
        <Button type="submit">ログイン</Button>
        <Button type="reset">リセット</Button>
        <Button onClick={() => inputRef.current.focus()}>入力欄に移動</Button>
      </form>
      <output data-testid="result">{result}</output>
      <PasswordInput
        aria-label="値を持つ"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <form onSubmit={(event) => event.preventDefault()}>
        <div>
          <label>
            中に置いたパスワード
            <PasswordInput />
          </label>
        </div>
        <Button type="submit">中に置いた形で送信</Button>
      </form>
      <output data-testid="length">{text.length} 文字</output>
      <PasswordInput aria-label="読み取り専用" {...readOnly(true)} {...initial("hunter2")} />
    </main>
  );
}

export const markup = { Markup };
export const scenes = { Login };
