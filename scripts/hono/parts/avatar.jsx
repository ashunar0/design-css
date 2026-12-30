// Avatar の見本
import { Avatar, Button } from "ui";
import { useState } from "lib";

const image = (color) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="${color}"/></svg>`)}`;

function Markup() {
  return (
    <div>
      <Avatar name="Sato" />
      <Avatar name=" 𠮷田" size="lg" />
      <Avatar name="" />
      <Avatar name="山田 太郎" aria-label="山田 太郎" id="yamada" />
    </div>
  );
}

function Behavior() {
  const [src, setSrc] = useState(image("red"));
  const [count, setCount] = useState(0);
  return (
    <main>
      <Avatar name="佐藤" src={src} data-testid="avatar" />
      <Button onClick={() => setSrc(image("blue"))}>別の画像</Button>
      <Button onClick={() => setSrc("data:image/png;base64,AAAA")}>壊れた画像</Button>
      <Button onClick={() => setSrc(undefined)}>画像なし</Button>
      <Button onClick={() => setCount(count + 1)}>描き直し {count}</Button>
    </main>
  );
}

export const markup = { Markup };
export const scenes = { Behavior };
