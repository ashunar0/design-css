// Tag の見本
import { Button, Tag } from "ui";
import { useRef, useState } from "lib";

const Markup = () => (
  <div>
    <Tag.Root>経理部</Tag.Root>
    <Tag.Group aria-label="条件">
      <Tag.Root id="tag">
        <Tag.Type>部署</Tag.Type>経理部
        <Tag.Remove aria-label="「経理部」を外す" disabled />
      </Tag.Root>
      <Tag.Root>
        営業部<Tag.Remove aria-label="「営業部」を外す">外す</Tag.Remove>
      </Tag.Root>
    </Tag.Group>
  </div>
);

/** waits を渡すと、検査が reply を送るまで消さない */
function Removable({ name, waits, withReset = true }) {
  const all = ["下書き", "承認待ち", "差し戻し"];
  const [tags, setTags] = useState(all);
  const [captured, setCaptured] = useState(0);
  const reset = useRef(null);
  const remove = (tag) => setTags((tags) => tags.filter((other) => other !== tag));
  return (
    <section>
      <Tag.Group
        aria-label={name}
        returnFocusTo={withReset ? reset : undefined}
        onClickCapture={() => setCaptured((n) => n + 1)}
      >
        {tags.map((tag) => (
          <Tag.Root key={tag}>
            {tag}
            <Tag.Remove
              aria-label={`${name}「${tag}」を外す`}
              onClick={() =>
                waits ? addEventListener("reply", () => remove(tag), { once: true }) : remove(tag)
              }
            />
          </Tag.Root>
        ))}
      </Tag.Group>
      <button type="button" ref={reset} onClick={() => setTags(all)}>
        {name}を元に戻す
      </button>
      <output data-testid={name}>{captured}</output>
    </section>
  );
}

/** 最後の 1 つを外すと、Group ごと消える */
function Whole() {
  const [shown, setShown] = useState(true);
  const heading = useRef(null);
  return (
    <section>
      <h2 ref={heading} tabIndex={-1}>
        絞り込み
      </h2>
      {shown && (
        <Tag.Group aria-label="まとめて消える" returnFocusTo={heading}>
          <Tag.Root>
            最後
            <Tag.Remove aria-label="最後の 1 つを外す" onClick={() => setShown(false)} />
          </Tag.Root>
        </Tag.Group>
      )}
      <Button>後ろのボタン</Button>
    </section>
  );
}

const Behavior = () => (
  <main>
    <Removable name="条件" />
    <Removable name="返事を待つ条件" waits />
    <Removable name="戻る先のない条件" withReset={false} />
    <Whole />
  </main>
);

export const markup = { Markup };
export const scenes = { Behavior };
