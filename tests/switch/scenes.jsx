// Switch の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Switch } from "#ui/switch";
import { Form, readOnly } from "../field/form";

export const Basic = () => (
  <Form>
    <Switch name="notify">通知</Switch>
  </Form>
);

export function Fixed() {
  const [calls, setCalls] = useState(0);
  const count = () => setCalls((count) => count + 1);
  return (
    <div>
      <Switch checked={false} onChange={count}>
        断る
      </Switch>
      <Switch {...readOnly(true)} onChange={count}>
        読み取り専用
      </Switch>
      <output>{calls}</output>
    </div>
  );
}
