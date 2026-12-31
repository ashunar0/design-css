// PasswordInput の見本。React 版と Hono 版の両方で使う
import { PasswordInput } from "#ui/password-input";
import { Form } from "../field/form";

export const Login = () => (
  <Form>
    <PasswordInput aria-label="パスワード" name="password" />
  </Form>
);

/** Hono では、label や div の中に置くと、フォームに入る前にコンポーネントの処理が動くことがある */
export const Nested = () => (
  <Form>
    <div>
      <label>
        パスワード
        <PasswordInput name="password" />
      </label>
    </div>
  </Form>
);

export const States = () => (
  <div>
    <PasswordInput id="standard" />
    <PasswordInput id="new" autoComplete="new-password" autocomplete="new-password" disabled />
  </div>
);
