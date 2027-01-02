/** @jsxImportSource hono/jsx */
// packages/react/src/components/slider/slider.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { useContext, useId, useLayoutEffect, useRef } from "hono/jsx";
import type { ChangeEvent, ComponentProps, ReactNode } from "../../../jsx";
import { hitRatios, moveThumb, onDragEnd, toRatio } from "@design-css/core/internal";
import {
  read,
  useAttribute,
  useComputed,
  useControllable,
  useValue,
  type MaybeSignal,
} from "../../../lib/state";
import { useFormReset } from "../../../lib/use-form-reset";
import { useTextValue } from "../../../lib/use-text-value";
import { FieldContext, useFieldControlProps, useFieldReadOnly } from "../field-context";

// 操作と読み上げは、全体に重ねた透明な <input type="range"> に任せる。つまみ 1 つにつき 1 つ置く。
// 線とつまみは、値に合わせて slider.css が描く
type Flag = boolean | undefined;

export type SliderProps = Omit<ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** 名前。表示しない場合は aria-label で付ける。Field の中では Field.Label を使う */
  label?: ReactNode;
  /** 今の値を表示する */
  showValue?: boolean;
  /** 1 つの値は [50]、範囲は [20, 80] */
  value?: MaybeSignal<number[] | undefined>;
  /** 最初の値。標準は [min]。範囲にする場合は 2 つ渡す */
  defaultValue?: number[];
  /** 動かしている間も、値が変わるたびに呼ぶ */
  onValueChange?: (details: { value: number[] }) => void;
  /** 動かし終わったときに呼ぶ。サーバーへの保存などに使う */
  onValueChangeEnd?: (details: { value: number[] }) => void;
  min?: number;
  max?: number;
  step?: number;
  /** 線の下に表示する目盛り。数字だけを渡すと、値と同じ形で表示する */
  marks?: (number | { value: number; label: ReactNode })[];
  /** 数字の形。Intl.NumberFormat に渡す */
  formatOptions?: Intl.NumberFormatOptions;
  /** 範囲では、同じ名前で、下限と上限を順に送信する */
  name?: string;
  disabled?: MaybeSignal<Flag>;
  invalid?: MaybeSignal<Flag>;
  readonly?: MaybeSignal<Flag>;
};

/** CSS に渡す位置（0〜1）。Hono は数値に px を付けるので、文字列にする */
const position = (values: Record<`--_slider-${string}`, number>) =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, String(value)]),
  ) as ComponentProps<"div">["style"];

/** どちらのつまみにも渡す属性 */
type ThumbInputProps = {
  id?: string | undefined;
  name: string | undefined;
  step: number;
  disabled?: MaybeSignal<Flag>;
  "aria-label"?: MaybeSignal<string | undefined>;
  "aria-describedby"?: MaybeSignal<string | undefined>;
  "aria-invalid": MaybeSignal<"true" | undefined>;
  "aria-readonly": MaybeSignal<"true" | undefined>;
};

type SliderState = {
  values: () => number[];
  isRange: () => boolean;
  /** index 番目のつまみを動かす */
  move: (index: number, next: number) => void;
  startDrag: () => void;
  format: (value: number) => string;
  scale: { min: number; max: number };
};

function Thumb({
  slider,
  index,
  labelId,
  input,
}: {
  slider: SliderState;
  index: number;
  /** つまみが 2 つのときに、「下限」「上限」の前に読み上げる名前 */
  labelId: () => string | undefined;
  input: ThumbInputProps;
}) {
  const { values, isRange, scale } = slider;
  const ownId = useId();
  const id = index === 0 ? (input.id ?? ownId) : ownId;
  const value = () => values()[index] ?? scale.min;
  const end = index === 0 ? "下限" : "上限";
  const ariaLabel = () => read(input["aria-label"]);
  const text = useTextValue({
    value: useAttribute(() => String(value())),
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      slider.move(index, Number((event.currentTarget as HTMLInputElement).value)),
  });
  return (
    <>
      <input
        {...input}
        type="range"
        id={id}
        // Safari は、tabindex がないと Tab で移らない
        tabindex={0}
        aria-label={computed(() => isRange() ? [ariaLabel(), end].filter(Boolean).join(" ") : ariaLabel())}
        aria-labelledby={computed(() => isRange() && labelId() ? `${labelId()} ${id}` : labelId())}
        aria-valuetext={computed(() => slider.format(value()))}
        min={scale.min}
        max={scale.max}
        {...text}
        onPointerDown={slider.startDrag}
        style={computed(() => position({
          "--_slider-from": hitRatios(values(), index, scale).from,
          "--_slider-to": hitRatios(values(), index, scale).to,
        }))}
        data-scope="slider"
        data-part="input"
      />
      <span
        style={computed(() => position({ "--_slider-position": toRatio(value(), scale) }))}
        data-scope="slider"
        data-part="thumb"
      />
    </>
  );
}

/** 範囲の中から、おおよその値を選択する。正確な数字の入力には NumberInput を使う */
export function Slider({
  label,
  showValue,
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueChangeEnd,
  min = 0,
  max = 100,
  step = 1,
  marks,
  formatOptions,
  name,
  id,
  disabled: disabledProp,
  invalid: invalidProp,
  readonly: readOnlyProp,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  ...props
}: SliderProps) {
  const ownLabelId = useId();
  const field = useContext(FieldContext);
  const {
    invalid,
    required: _required,
    "aria-invalid": ariaInvalid,
    "aria-labelledby": fieldLabelledby,
    ...control
  } = useFieldControlProps({
    id,
    disabled: disabledProp,
    invalid: invalidProp,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    "aria-describedby": ariaDescribedby,
  });
  const readonly = useFieldReadOnly(readOnlyProp);
  const isInvalid = useComputed(() => read(invalid) || String(read(ariaInvalid)) === "true");
  const isDisabled = useComputed(() => !!read(control.disabled));

  const [values, setValues] = useControllable(valueProp, defaultValue ?? [min], (next) =>
    onValueChange?.({ value: next }),
  );
  const isRange = useComputed(() => values().length > 1);
  const scale = { min, max };
  const number = new Intl.NumberFormat("ja-JP", formatOptions);
  const format = (value: number) => number.format(value);

  const rootRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  /** 動かし終わったときに渡す値。ドラッグの終わりは、描画とは別に届く */
  const last = useRef<number[] | null>(null);
  const finish = useRef(() => {});
  useLayoutEffect(() => {
    finish.current = () => {
      if (last.current) onValueChangeEnd?.({ value: last.current });
      last.current = null;
    };
  });
  const slider: SliderState = {
    values,
    isRange,
    format,
    scale,
    move: (index, next) => {
      // range には、読み取り専用の属性がない
      if (readonly()) return;
      const moved = moveThumb(values(), index, next);
      if (moved[index] === values()[index]) return;
      last.current = moved;
      setValues(moved);
      if (!isDragging.current) finish.current();
    },
    startDrag: () => {
      isDragging.current = true;
      onDragEnd(() => {
        isDragging.current = false;
        finish.current();
      });
    },
  };

  const [initialValue] = useValue(() => values());
  useFormReset(
    () => rootRef.current,
    () => setValues(initialValue()),
  );

  const labelId = useComputed(() => {
    if (label) return ownLabelId;
    return read(fieldLabelledby) ?? (field?.hasLabel() && !ariaLabel ? field.labelId : undefined);
  });
  const input: ThumbInputProps = {
    ...control,
    step,
    name,
    "aria-invalid": useAttribute<"true" | undefined>(() => (isInvalid() ? "true" : undefined)),
    "aria-readonly": useAttribute<"true" | undefined>(() => (readonly() ? "true" : undefined)),
  };
  return (
    <div
      {...props}
      ref={rootRef}
      data-disabled={computed(() => isDisabled() ? "" : undefined)}
      data-invalid={computed(() => isInvalid() ? "" : undefined)}
      data-scope="slider"
      data-part="root"
    >
      {label && (
        <span id={ownLabelId} data-scope="slider" data-part="label">
          {label}
        </span>
      )}
      <Dynamic>{() => showValue && (
        <span data-scope="slider" data-part="value-text">
          {values().map(format).join(" 〜 ")}
        </span>
      )}</Dynamic>
      <div
        style={computed(() => position({
          "--_slider-start": isRange() ? toRatio(values()[0]!, scale) : 0,
          "--_slider-end": toRatio(values()[values().length - 1]!, scale),
        }))}
        data-scope="slider"
        data-part="control"
      >
        <Thumb slider={slider} index={0} labelId={labelId} input={input} />
        <Dynamic>{() => isRange() && <Thumb slider={slider} index={1} labelId={labelId} input={input} />}</Dynamic>
      </div>
      {marks && (
        <div aria-hidden="true" data-scope="slider" data-part="marks">
          {marks.map((mark) => {
            const { value, label: text } =
              typeof mark === "number" ? { value: mark, label: format(mark) } : mark;
            return (
              <span
                key={value}
                style={position({ "--_slider-position": toRatio(value, scale) })}
                data-scope="slider"
                data-part="mark"
              >
                <span data-scope="slider" data-part="mark-label">
                  {text}
                </span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
