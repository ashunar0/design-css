// Button の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Button } from "#ui/button";

export function Blocked() {
  const [pressed, setPressed] = useState([]);
  const press = (name) => () => setPressed((names) => [...names, name]);
  return (
    <main>
      <Button loading onClick={press("処理中")}>
        処理中
      </Button>
      <Button asChild disabled onClick={press("リンクの外側")}>
        <a href="#next" onClick={press("リンク")}>
          無効なリンク
        </a>
      </Button>
      <Button onClick={press("押せる")}>押せる</Button>
      <output>{pressed.join(" ")}</output>
    </main>
  );
}
