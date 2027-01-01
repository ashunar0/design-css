import { Avatar, type AvatarSize } from "@design-css/react";
import { Item } from "../item";

const sizes: AvatarSize[] = ["xs", "sm", "md", "lg", "xl", "2xl"];
// 横長の画像。中央を切り抜いて表示する
const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#7a9cc6"/><circle cx="80" cy="38" r="18" fill="#fff"/><circle cx="80" cy="92" r="32" fill="#fff"/></svg>',
)}`;

export function AvatarSection() {
  return (
    <section id="avatar">
      <h2>Avatar</h2>
      <Item title="size">
        <div className="row">
          {sizes.map((size) => (
            <Avatar key={size} size={size} name="山田 太郎" />
          ))}
        </div>
      </Item>
      <Item title="画像">
        <div className="row">
          {sizes.map((size) => (
            <Avatar key={size} size={size} name="山田 太郎" src={photo} />
          ))}
        </div>
      </Item>
      <Item title="読み込めない画像">
        <div className="row">
          <Avatar name="佐藤 花子" src="data:image/png;base64,AAAA" />
          佐藤 花子
        </div>
      </Item>
      <Item title='loading="lazy"'>
        <Avatar name="山田 太郎" src={photo} loading="lazy" />
      </Item>
      <Item title="名前の文字">
        <div className="row">
          {["Smith", "𠮷田 次郎", " 高橋", "🍊みかん", ""].map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </div>
      </Item>
      <Item title="aria-label（単独で使用）">
        <Avatar name="山田 太郎" aria-label="山田 太郎" />
      </Item>
    </section>
  );
}
