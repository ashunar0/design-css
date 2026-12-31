// Avatar の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { Avatar } from "#ui/avatar";

const image = (color) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="${color}"/></svg>`)}`;
const sources = {
  青い画像: image("blue"),
  壊れた画像: "data:image/png;base64,AAAA",
  画像なし: undefined,
};

export function Changing() {
  const [src, setSrc] = useState(image("red"));
  return (
    <div>
      <Avatar name="佐藤" src={src} data-testid="avatar" />
      {Object.entries(sources).map(([name, next]) => (
        <button key={name} type="button" onClick={() => setSrc(next)}>
          {name}
        </button>
      ))}
    </div>
  );
}

export const Names = () => (
  <div>
    <Avatar name="Sato" />
    <Avatar name=" 𠮷田" />
    <Avatar name="🍊 みかん" />
    <Avatar name="" />
    <Avatar name="山田" aria-label="山田 太郎" />
  </div>
);
