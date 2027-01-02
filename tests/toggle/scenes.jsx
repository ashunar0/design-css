// Toggle の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Toggle } from "#ui/toggle";

const icon = <svg viewBox="0 0 24 24" />;

export const States = () => (
  <div>
    <Toggle size="sm">オフ</Toggle>
    <Toggle defaultPressed>オン</Toggle>
    <Toggle label="検索">{icon}</Toggle>
    <Toggle disabled>無効</Toggle>
  </div>
);

export function Controlled() {
  const [pressed, setPressed] = useState(false);
  const [calls, setCalls] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setCalls(100);
      }}
    >
      <Toggle pressed={pressed} onPressedChange={(details) => setPressed(details.pressed)}>
        使う側が持つ
      </Toggle>
      <Toggle pressed={false} onPressedChange={() => setCalls((count) => count + 1)}>
        断る
      </Toggle>
      <Toggle onClick={(event) => event.preventDefault()}>止める</Toggle>
      <output>{`${pressed} ${calls}`}</output>
    </form>
  );
}
