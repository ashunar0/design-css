// Tag の見本。React 版と Hono 版の両方で使う
import { useRef, useState } from "#jsx";
import { Tag } from "#ui/tag";

const all = ["下書き", "承認待ち", "差し戻し"];

/** waits は、テストが reply を送るまで消さない。サーバーの返事を待つ画面の代わり */
function Tags({ waits = false, hasTarget = true }) {
  const [tags, setTags] = useState(all);
  const target = useRef(null);
  const remove = (tag) => setTags((tags) => tags.filter((other) => other !== tag));
  return (
    <div>
      <Tag.Group aria-label="条件" returnFocusTo={hasTarget ? target : undefined}>
        {tags.map((tag) => (
          <Tag.Root key={tag}>
            {tag}
            <Tag.Remove
              aria-label={`${tag}を外す`}
              onClick={() =>
                waits ? addEventListener("reply", () => remove(tag), { once: true }) : remove(tag)
              }
            />
          </Tag.Root>
        ))}
      </Tag.Group>
      <button type="button" ref={target} onClick={() => setTags(all)}>
        元に戻す
      </button>
    </div>
  );
}

export const Removable = () => <Tags />;
export const Waiting = () => <Tags waits />;
export const WithoutTarget = () => <Tags hasTarget={false} />;

/** 最後の 1 つを外すと、Group ごと消える */
export function Whole() {
  const [isShown, setIsShown] = useState(true);
  const heading = useRef(null);
  return (
    <section>
      <h2 ref={heading} tabIndex={-1}>
        絞り込み
      </h2>
      {isShown && (
        <Tag.Group aria-label="条件" returnFocusTo={heading}>
          <Tag.Root>
            <Tag.Type>状態</Tag.Type>下書き
            <Tag.Remove aria-label="下書きを外す" onClick={() => setIsShown(false)} />
          </Tag.Root>
        </Tag.Group>
      )}
    </section>
  );
}
