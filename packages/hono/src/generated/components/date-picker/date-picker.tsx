/** @jsxImportSource hono/jsx */
// packages/react/src/components/date-picker/date-picker.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import * as datePicker from "@zag-js/date-picker";
import { createContext, useContext, useId, useRef } from "hono/jsx";
import type { ComponentProps, RefObject } from "../../../jsx";
import { isComposing } from "@design-css/core/functions";
import {
  read,
  useComputed,
  useControllable,
  useValue,
  useWatch,
  type MaybeSignal,
} from "../../../lib/state";
import { useCustomValidity } from "../../lib/use-custom-validity";
import { useFormReset } from "../../../lib/use-form-reset";
import { usePresence } from "../../lib/use-presence";
import { Part, useMachine, type PartProps } from "../../../lib/zag";
import { FieldContext, joinIds, useFieldDisabled } from "../field-context";
import type { InputSize } from "../input";
import { useTopLayer } from "../top-layer";
import { Calendar } from "./calendar";
import { ApiContext, useApi } from "./context";
import { formatDate, isIsoDate, parseDate, today } from "@design-css/core/internal";

// カレンダーの動きは Zag.js、見た目は date-picker.css と input.css。
// data-scope と data-part を {...props} の後ろにも書く理由は select.tsx と同じ。
//
// 入力欄は Zag.js のものを使わない。Zag.js は、入力した内容を次のように別の日付に変えるため
//   解釈できない文字 → カレンダーで候補になっている日付 / min・max の外 → 範囲の端の日付 /
//   終了日より後の開始日 → 開始日と終了日を入れ替える
type Draft = { index: number; text: string };
/** 変わる値は、読む関数で渡す */
type RootContextValue = {
  size?: InputSize;
  range: boolean;
  value: () => string[];
  /** 入力の途中の文字。欄を離れるまで、日付に変えない */
  draft: () => Draft | null;
  setDraft: (draft: Draft | null) => void;
  setDate: (index: number, date: string) => void;
  accepts: (date: string) => boolean;
  controlRef: RefObject<HTMLDivElement | null>;
  labelId: string;
  inputId: (index: number) => string;
  triggerId: string;
  presence: ReturnType<typeof usePresence>;
  disabled: () => boolean | undefined;
  readonly: () => boolean | undefined;
  required: () => boolean | undefined;
  invalid: () => boolean | undefined;
  form?: string;
};
const RootContext = createContext<RootContextValue | null>(null);
const useRoot = () => {
  const context = useContext(RootContext);
  if (!context) throw new Error("DatePicker.Root の中で使ってください");
  return context;
};

const viewNames = { day: "月", month: "年", year: " 10 年" } as const;
const translations: datePicker.Props["translations"] = {
  content: "カレンダー",
  trigger: (open) => (open ? "カレンダーを閉じる" : "カレンダーを開く"),
  viewTrigger: (_, next) => (next === "month" ? "月を選択" : "年を選択"),
  prevTrigger: (view) => `前の${viewNames[view]}`,
  nextTrigger: (view) => `次の${viewNames[view]}`,
  dayCell: (state) =>
    [
      state.valueText,
      state.today && "今日",
      state.firstInRange && "開始日",
      state.lastInRange && "終了日",
      state.selected && !state.firstInRange && !state.lastInRange && "選択中",
      state.unavailable && "選択不可",
    ]
      .filter(Boolean)
      .join("、"),
};

const earlier = (a: string, b: string) => (a < b ? a : b);
const later = (a: string, b: string) => (a > b ? a : b);

export type DatePickerRootProps = Omit<
  ComponentProps<"div">,
  "value" | "defaultValue" | "onChange"
> & {
  /** range は期間の選択 */
  selectionMode?: "single" | "range";
  /** "2026-12-28" の形。期間は [開始日, 終了日] で、片方だけのときは、もう片方が "" になる */
  value?: MaybeSignal<string[] | undefined>;
  defaultValue?: string[];
  onValueChange?: (details: { value: string[] }) => void;
  /** 選択できる最初の日。"2026-12-28" の形 */
  min?: MaybeSignal<string | undefined>;
  /** 選択できる最後の日 */
  max?: MaybeSignal<string | undefined>;
  /** フォームで送信する名前。期間は、同じ名前で開始日、終了日の順に送信する */
  name?: string;
  form?: string;
  disabled?: MaybeSignal<boolean | undefined>;
  readonly?: MaybeSignal<boolean | undefined>;
  required?: MaybeSignal<boolean | undefined>;
  invalid?: MaybeSignal<boolean | undefined>;
  size?: InputSize;
};

/** 日付を、直接の入力とカレンダーで選択する欄 */
function Root({
  selectionMode = "single",
  value: valueProp,
  defaultValue = [],
  onValueChange,
  min,
  max,
  name,
  form,
  disabled: disabledProp,
  readonly: readOnlyProp,
  required: requiredProp,
  invalid: invalidProp,
  size,
  children,
  ...props
}: DatePickerRootProps) {
  const field = useContext(FieldContext);
  const disabled = useFieldDisabled(disabledProp);
  const readonly = useComputed(() => read(readOnlyProp) ?? field?.readonly());
  const required = useComputed(() => read(requiredProp) ?? field?.required());
  const invalid = useComputed(() => read(invalidProp) ?? field?.invalid());
  const range = selectionMode === "range";

  const [draft, setDraft] = useValue<Draft | null>(null);
  const [value, changeValue] = useControllable(valueProp, defaultValue, (next) =>
    onValueChange?.({ value: next }),
  );
  const setValue = (next: string[]) => {
    const cleaned = range
      ? next.some(Boolean)
        ? [next[0] ?? "", next[1] ?? ""]
        : []
      : next.filter(Boolean);
    if (cleaned.join() !== value().join()) changeValue(cleaned);
  };
  const setDate = (index: number, date: string) =>
    setValue(range ? [0, 1].map((i) => (i === index ? date : (value()[i] ?? ""))) : [date]);
  const clamp = (date: string) => {
    const [from, to] = [read(min), read(max)];
    const result = from ? later(date, from) : date;
    return to ? earlier(result, to) : result;
  };
  const accepts = (date: string) => clamp(date) === date;

  const id = useId();
  const labelId = field?.labelId ?? `${id}-label`;
  const inputId = (index: number) => {
    const base = field?.controlId ?? `${id}-input`;
    return index === 0 ? base : `${base}-${index}`;
  };
  const triggerId = `${id}-trigger`;
  const controlRef = useRef<HTMLDivElement | null>(null);

  const api = useMachine(datePicker.machine, datePicker.connect, () => {
    const dates = value().filter(isIsoDate);
    // Zag.js は、min と max の外の値を範囲の端に変える。最初から外にある値を変えないよう、範囲を広げて渡し、
    // 選択できない日は isDateUnavailable で決める。月の初めと終わりまで広げるのは、
    // 月の表で、min と max がある月を選択できない場合があるため
    const [from, to] = [read(min), read(max)];
    const first = from && dates.reduce(earlier, from);
    const last = to && dates.reduce(later, to);
    return {
      id,
      selectionMode,
      value: dates.map((date) => datePicker.parse(date)),
      onValueChange: (details: datePicker.ValueChangeDetails) =>
        setValue(details.value.map(String)),
      defaultFocusedValue: datePicker.parse(dates[0] ?? clamp(today())),
      min: first ? datePicker.parse(first).set({ day: 1 }) : undefined,
      max: last ? datePicker.parse(last).set({ day: 31 }) : undefined,
      isDateUnavailable: (date: datePicker.DateValue) => !accepts(String(date)),
      disabled: disabled(),
      readonly: readonly(),
      invalid: invalid(),
      locale: "ja-JP",
      startOfWeek: 0,
      // 今日の印に使う。標準は UTC なので、日本の朝は前の日になる
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      translations,
      ids: { label: () => labelId, input: inputId, trigger: triggerId },
      positioning: {
        placement: "bottom-start" as const,
        getAnchorElement: () => controlRef.current,
      },
    };
  });

  // 期間の途中で閉じると、Zag.js は次に選択する日を終了日とみなす。値を空にしたときは、開始日に戻す
  useWatch(
    () => !value().some(isIsoDate),
    (isEmpty) => {
      if (isEmpty) api().clearValue({ focus: false });
    },
  );

  const presence = usePresence(() => api().open, {
    lazyMount: true,
    unmountOnExit: true,
  });

  const [initialValue] = useValue(() => value());
  useFormReset(
    () => controlRef.current,
    () => {
      setDraft(null);
      setValue(initialValue());
    },
  );

  return (
    <RootContext.Provider
      value={{
        size,
        range,
        value,
        draft,
        setDraft,
        setDate,
        accepts,
        controlRef,
        labelId,
        inputId,
        triggerId,
        presence,
        disabled,
        readonly,
        required,
        invalid,
        form,
      }}
    >
      <ApiContext.Provider value={api}>
        <Part
          as="div"
          zag={() => api().getRootProps()}
          {...props}
          data-scope="date-picker"
          data-part="root"
        >
          {children}
          {name &&
            (range ? [0, 1] : [0]).map((index) => (
              <SubmittedValue key={index} name={name} index={index} />
            ))}
        </Part>
      </ApiContext.Provider>
    </RootContext.Provider>
  );
}

/** フォームで送信する値 */
function SubmittedValue({ name, index }: { name: string; index: number }) {
  const { value, disabled, form } = useRoot();
  return (
    <input
      type="hidden"
      name={name}
      form={form}
      value={computed(() => value()[index] ?? "")}
      disabled={computed(() => disabled())}
    />
  );
}

/** Field の中では使わず、Field.Label を置く */
function Label(props: PartProps<"label">) {
  const api = useApi();
  return (
    <Part
      as="label"
      zag={() => api().getLabelProps()}
      {...props}
      data-scope="date-picker"
      data-part="label"
    />
  );
}

/**
 * 入力欄とボタンを囲む枠。Zag.js の getControlProps() は使わない。
 * id を付けると、日付を選択したあとのフォーカスが、ボタンではなく入力欄に移る
 */
function Control({ ref, onClick, ...props }: ComponentProps<"div">) {
  const { size, controlRef, disabled, invalid } = useRoot();
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- マウスで枠の余白を押したときの補助。キーボードでは入力欄に直接移れる
    <div
      data-size={size}
      data-invalid={computed(() => invalid() ? "" : undefined)}
      data-disabled={computed(() => disabled() ? "" : undefined)}
      {...props}
      ref={(node: HTMLElementTagNameMap["div"] | null) => {
        controlRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      onClick={(event) => {
        onClick?.(event);
        // 枠の中の空いている場所を押しても、入力を始められるようにする
        if (event.target === (event.currentTarget as HTMLElementTagNameMap["div"]))
          (event.currentTarget as HTMLElementTagNameMap["div"]).querySelector("input")?.focus();
      }}
      data-scope="date-picker"
      data-part="control"
    />
  );
}

/** 入力欄。期間のときは、開始日に index={0}、終了日に index={1} を渡す */
function Input({
  index = 0,
  ref,
  onChange,
  onKeyDown,
  onBlur,
  ...props
}: Omit<ComponentProps<"input">, "value" | "defaultValue" | "name"> & {
  index?: 0 | 1;
}) {
  const {
    range,
    value,
    draft,
    setDraft,
    setDate,
    accepts,
    labelId,
    inputId,
    disabled,
    readonly,
    required,
    invalid,
    form,
  } = useRoot();
  const describedBy = useContext(FieldContext)?.describedBy;
  const id = inputId(index);
  const text = () => {
    const current = draft();
    return current?.index === index ? current.text : undefined;
  };

  /** 入力を確定する。解釈できない文字と、選択できない日付は、Combobox と同じく元の値に戻す */
  const commit = () => {
    const typed = text();
    if (typed === undefined) return;
    const date = parseDate(typed);
    if (date && accepts(date)) setDate(index, date);
    setDraft(null);
  };

  // 開始日より前の終了日は、入れ替えずに残す。そのまま送信されないよう、ブラウザの検証でエラーにする
  const inputRef = useRef<HTMLInputElement | null>(null);
  useCustomValidity(
    () => inputRef.current,
    () => {
      const [start, end] = value();
      return index === 1 && !!start && !!end && start > end
        ? "終了日には、開始日以降の日付を入力してください。"
        : "";
    },
  );

  return (
    <input
      type="text"
      autocomplete="off"
      autocorrect="off"
      {...({ spellcheck: "false" } as object)}
      placeholder="年/月/日"
      form={form}
      disabled={computed(() => disabled())}
      readonly={computed(() => readonly())}
      required={computed(() => required())}
      aria-invalid={computed(() => invalid() ? "true" : undefined)}
      {...(range && {
        // 欄のラベルに続けて読み上げる。例: 請求期間 開始日
        "aria-label": index === 0 ? "開始日" : "終了日",
        "aria-labelledby": props["aria-label"] ? undefined : `${labelId} ${id}`,
      })}
      {...props}
      aria-describedby={computed(() => joinIds(describedBy?.(), props["aria-describedby"]))}
      id={id}
      ref={(node: HTMLElementTagNameMap["input"] | null) => {
        inputRef.current = node;
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      value={computed(() => text() ?? formatDate(value()[index]))}
      onChange={(event) => {
        onChange?.(event);
        const next = (event.currentTarget as HTMLElementTagNameMap["input"]).value;
        setDraft({ index, text: next });
        if (next === "") setDate(index, "");
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" || isComposing(event)) return;
        // 入力を確定するだけにして、フォームは送信しない。もう一度押すと送信する
        if (event.defaultPrevented || !text()) return;
        event.preventDefault();
        commit();
      }}
      onBlur={(event) => {
        onBlur?.(event);
        commit();
      }}
      data-scope="date-picker"
      data-part="input"
    />
  );
}

/** 期間の、開始日と終了日の間の「〜」 */
function RangeSeparator({ children = "〜", ...props }: ComponentProps<"span">) {
  return (
    <span aria-hidden="true" {...props} data-scope="date-picker" data-part="range-separator">
      {children}
    </span>
  );
}

/** カレンダーを開閉するボタン。中身がなければ CSS がアイコンを描く */
function Trigger(props: PartProps<"button">) {
  const api = useApi();
  const { labelId, triggerId, readonly } = useRoot();
  return (
    <Part
      as="button"
      zag={() => api().getTriggerProps()}
      aria-labelledby={props["aria-label"] ? undefined : `${labelId} ${triggerId}`}
      data-readonly={computed(() => readonly() ? "" : undefined)}
      {...props}
      id={triggerId}
      data-scope="date-picker"
      data-part="trigger"
    />
  );
}

/** カレンダー。書いた場所に置いたまま、開いている間だけ最前面に表示する */
function Content({ children = <Calendar />, ...props }: PartProps<"div">) {
  const api = useApi();
  const { hidden, isMounted } = useRoot().presence;
  const { ref, popover } = useTopLayer(() => api().open);
  if (!isMounted()) return null;
  return (
    <Part
      as="div"
      zag={() => api().getPositionerProps()}
      ref={ref}
      popover={popover}
      data-scope="date-picker"
      data-part="positioner"
    >
      <Part
        as="div"
        zag={() => ({ ...api().getContentProps(), hidden: hidden() })}
        {...props}
        data-scope="date-picker"
        data-part="content"
      >
        {children}
      </Part>
    </Part>
  );
}

export const DatePicker = {
  Root,
  Label,
  Control,
  Input,
  RangeSeparator,
  Trigger,
  Content,
};
