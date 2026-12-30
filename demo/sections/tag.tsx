import { useRef, useState } from "react";
import { Button, Tag } from "@design-css/react";
import { Item } from "../item";

const initial = [
  { type: "ステータス", label: "下書き" },
  { type: "ステータス", label: "承認待ち" },
  { type: "取引先", label: "株式会社サンプル商事" },
];

function RemovableTags() {
  const [tags, setTags] = useState(initial);
  const reset = useRef<HTMLButtonElement>(null);
  return (
    <div className="row">
      <Tag.Group aria-label="絞り込みの条件" returnFocusTo={reset}>
        {tags.map((tag) => (
          <Tag.Root key={tag.label}>
            <Tag.Type>{tag.type}</Tag.Type>
            {tag.label}
            <Tag.Remove
              aria-label={`${tag.type}「${tag.label}」を外す`}
              onClick={() => setTags(tags.filter((other) => other !== tag))}
            />
          </Tag.Root>
        ))}
      </Tag.Group>
      <Button ref={reset} size="sm" emphasis="ghost" onClick={() => setTags(initial)}>
        条件を元に戻す
      </Button>
    </div>
  );
}

export function TagSection() {
  return (
    <section id="tag">
      <h2>Tag</h2>
      <Item title="標準">
        <div className="row">
          <Tag.Root>経理部</Tag.Root>
          <Tag.Root>
            <Tag.Type>部署</Tag.Type>
            経理部
          </Tag.Root>
        </div>
      </Item>
      <Item title="Remove">
        <RemovableTags />
      </Item>
      <Item title="無効">
        <div className="row">
          <Tag.Root>
            経理部
            <Tag.Remove aria-label="「経理部」を外す" disabled />
          </Tag.Root>
        </div>
      </Item>
      <Item title="長い名前">
        <div className="narrow">
          <Tag.Root>
            <Tag.Type>取引先</Tag.Type>
            株式会社サンプル商事 東日本営業本部 第一営業部
            <Tag.Remove aria-label="取引先「株式会社サンプル商事 東日本営業本部 第一営業部」を外す" />
          </Tag.Root>
        </div>
      </Item>
    </section>
  );
}
