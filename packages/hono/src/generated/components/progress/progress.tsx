/** @jsxImportSource hono/jsx */
// packages/react/src/components/progress/progress.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { createContext, useContext, useId } from "hono/jsx";
import type { ComponentProps, ReactNode } from "../../../jsx";
import { read, useComputed, type MaybeSignal } from "../../../lib/state";

// 見た目は progress.css。ここは、割合を計算して、属性と幅を出すだけ
type ProgressContextValue = {
  /** null は、終わりがわからない処理 */
  value: () => number | null;
  min: () => number;
  max: () => number;
  percent: () => number;
  /** 画面に出す文字。読み上げにも同じものを使う */
  text: () => string | undefined;
  labelId: string;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error("Progress の部品は Progress.Root の中に置く");
  return context;
}

type RootProps = ComponentProps<"div"> & {
  /** 今の値。終わりがわからない処理では null にする */
  value: MaybeSignal<number | null>;
  min?: MaybeSignal<number>;
  max?: MaybeSignal<number>;
  /** 数字の形。標準は % で、小数は四捨五入する */
  formatOptions?: Intl.NumberFormatOptions;
};

function Root({
  value: valueProp,
  min: minProp = 0,
  max: maxProp = 100,
  formatOptions,
  ...props
}: RootProps) {
  const labelId = useId();
  // 計算の誤差で範囲を超えることがあるので、範囲の中に収める。0 件のときの 0 / 0 は min として扱う
  const min = () => read(minProp);
  const max = () => read(maxProp);
  const value = useComputed(() => {
    const given = read(valueProp);
    return given === null ? null : Math.min(Math.max(given || 0, min()), Math.max(min(), max()));
  });
  const ratio = () => {
    const current = value();
    return current === null || max() <= min() ? 0 : (current - min()) / (max() - min());
  };
  const format = new Intl.NumberFormat("ja-JP", {
    style: "percent",
    ...formatOptions,
  });
  const isPercent = format.resolvedOptions().style === "percent";
  const percent = () => ratio() * 100;
  const text = () => {
    const current = value();
    return current === null ? undefined : format.format(isPercent ? ratio() : current);
  };
  return (
    <ProgressContext.Provider
      value={{
        value,
        min,
        max,
        percent,
        text,
        labelId,
      }}
    >
      <div
        {...props}
        data-state={computed(() => value() === null ? "indeterminate" : ratio() >= 1 ? "complete" : "loading")}
        data-scope="progress"
        data-part="root"
      />
    </ProgressContext.Provider>
  );
}

/** 名前。棒の aria-labelledby がこの要素を指すので、id は受け取らない */
function Label(props: Omit<ComponentProps<"span">, "id">) {
  return <span {...props} id={useProgress().labelId} data-scope="progress" data-part="label" />;
}

/** 数字。中身を書くと、その文字を表示する（「3 / 10 件」など）。その場合は、Track の aria-valuetext にも同じ文字を渡す */
function ValueText({ children, ...props }: ComponentProps<"span">) {
  const { text } = useProgress();
  return (
    <span {...props} data-scope="progress" data-part="value-text">
      <Dynamic>{() => children ?? text()}</Dynamic>
    </span>
  );
}

/**
 * 棒。role="progressbar" の中の文字は読み上げられないので、Root ではなくここに付ける。
 * Label を置かない場合は、aria-label で名前を付ける
 */
function Track(props: ComponentProps<"div">) {
  const { value, min, max, text, labelId } = useProgress();
  return (
    <div
      role="progressbar"
      aria-valuemin={computed(() => min())}
      aria-valuemax={computed(() => max())}
      aria-valuenow={computed(() => value() ?? undefined)}
      aria-valuetext={computed(() => text())}
      // Label がなければ指す先もないが、ブラウザは無視する
      aria-labelledby={props["aria-label"] ? undefined : labelId}
      {...props}
      data-scope="progress"
      data-part="track"
    />
  );
}

function Range({ style, ...props }: ComponentProps<"div">) {
  const { value, percent } = useProgress();
  return (
    <div
      {...props}
      style={computed(() => value() === null ? style : { ...style, width: `${percent()}%` })}
      data-scope="progress"
      data-part="range"
    />
  );
}

export type ProgressProps = Omit<RootProps, "children"> & {
  /** 名前。表示しない場合は aria-label で付ける */
  label?: ReactNode;
  /** 数字を表示する */
  showValue?: boolean;
};

/** 標準の形の Progress。並べ方や数字の文を変える場合は、Progress.Root から組み立てる */
function StandardProgress({
  label,
  showValue,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...props
}: ProgressProps) {
  return (
    <Root {...props}>
      {label && <Label>{label}</Label>}
      {showValue && <ValueText />}
      <Track
        {...(ariaLabel && { "aria-label": ariaLabel })}
        {...(ariaLabelledby && { "aria-labelledby": ariaLabelledby })}
      >
        <Range />
      </Track>
    </Root>
  );
}

export const Progress = /* @__PURE__ */ Object.assign(StandardProgress, {
  Root,
  Label,
  ValueText,
  Track,
  Range,
});
