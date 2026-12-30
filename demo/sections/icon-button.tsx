import { useState } from "react";
import { Icon, IconButton, Menu, type ButtonSize } from "@design-css/react";
import { more, search } from "../icons";
import { Item } from "../item";

const sizes: ButtonSize[] = ["xs", "sm", "md", "lg", "xl"];

export function IconButtonSection() {
  const [query, setQuery] = useState("");
  return (
    <section id="icon-button">
      <h2>IconButton</h2>
      <Item title="size">
        <div className="row">
          {sizes.map((size) => (
            <IconButton key={size} size={size} label={`検索（${size}）`}>
              <Icon>{search}</Icon>
            </IconButton>
          ))}
        </div>
      </Item>
      <Item title="round">
        <div className="row">
          {sizes.map((size) => (
            <IconButton key={size} round size={size} emphasis="solid" label={`検索（丸、${size}）`}>
              <Icon>{search}</Icon>
            </IconButton>
          ))}
          <IconButton round emphasis="outline" label="検索（丸、outline）">
            <Icon>{search}</Icon>
          </IconButton>
          <IconButton round emphasis="outline" loading label="検索（丸、処理中）">
            <Icon>{search}</Icon>
          </IconButton>
        </div>
      </Item>
      <Item title="asChild（リンク）">
        <IconButton asChild label="Checkbox へ移動">
          <a href="#checkbox">
            <Icon>{more}</Icon>
          </a>
        </IconButton>
      </Item>
      <Item title="Menu を開くボタン">
        <Menu.Root>
          <Menu.Trigger asChild>
            <IconButton label="もっと見る">
              <Icon>{more}</Icon>
            </IconButton>
          </Menu.Trigger>
          <Menu.Content>
            <Menu.Item value="copy">複製</Menu.Item>
          </Menu.Content>
        </Menu.Root>
      </Item>
      <Item title="送信ボタン">
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery("送信しました");
          }}
        >
          <IconButton type="submit" emphasis="outline" label="検索を実行">
            <Icon>{search}</Icon>
          </IconButton>
          <span data-testid="icon-button-result">{query}</span>
        </form>
      </Item>
    </section>
  );
}
