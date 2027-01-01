/** @jsxImportSource hono/jsx */
// packages/react/src/components/avatar/avatar.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { Dynamic } from "../../../lib/state";
import type { ComponentProps } from "../../../jsx";
import { read, useValue, type MaybeSignal } from "../../../lib/state";

// 見た目は avatar.css。ここは、画像を読み込めたかどうかを持つことと、HTML を出すことだけをする
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

export type AvatarProps = Omit<ComponentProps<"span">, "children"> & {
  /** 利用者の名前。画像がないときと、読み込めないときに、先頭の 1 文字を表示する */
  name: MaybeSignal<string>;
  /** 画像の URL */
  src?: MaybeSignal<string | undefined>;
  size?: AvatarSize;
  /** "lazy" にすると、画面に近づくまで画像を読み込まない。それまでは、名前の先頭の 1 文字を表示する */
  loading?: "lazy" | "eager";
};

/**
 * 利用者の画像。名前を隣に書く前提で、標準では読み上げない。
 * 名前がない場所に単独で置く場合は、aria-label に名前を渡す
 */
export function Avatar({ name, src: srcProp, size, loading, ...props }: AvatarProps) {
  const src = () => read(srcProp);
  const [result, setResult] = useValue<{ src: string; loaded: boolean } | undefined>(undefined);
  const loaded = () => (result()?.src === src() ? result()?.loaded : undefined);
  const label = props["aria-label"];
  // 結果は、読み込んだ画像の URL と一緒に覚える。src が変わった直後に、前の画像の結果が届くことがある
  const image = (url: string) => (
    <img
      key={url}
      // src より先に書く。Safari は、src を付けた時点で遅延の指定がないと、すぐに読み込む
      loading={loading}
      src={url}
      alt=""
      ref={(element: HTMLElementTagNameMap["img"] | null) => {
        // サーバーで描いた画像は、React が動き始める前に読み込みが終わり、イベントが届かないことがある
        if (element?.complete && loaded() === undefined)
          setResult({ src: url, loaded: element.naturalWidth > 0 });
      }}
      onLoad={() => setResult({ src: url, loaded: true })}
      onError={() => setResult({ src: url, loaded: false })}
      data-scope="avatar"
      data-part="image"
    />
  );
  return (
    <span
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : "true"}
      data-size={size}
      {...props}
      data-scope="avatar"
      data-part="root"
    >
      <Dynamic>{() => !loaded() && (
        <span data-scope="avatar" data-part="fallback">
          {/* name[0] では、絵文字や「𠮷」のような文字が半分に切れる */}
          {Array.from(read(name).trim())[0]}
        </span>
      )}</Dynamic>
      <Dynamic>{() => src() && loaded() !== false && image(src()!)}</Dynamic>
    </span>
  );
}
