/** @jsxImportSource hono/jsx */
// packages/react/src/components/steps/steps.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import { createContext, useContext, useId, useRef } from "hono/jsx";
import type { ComponentProps, FocusEvent, ReactNode, RefObject } from "../../../jsx";
import { pressOnce } from "@design-css/core/internal";
import { useAttribute, useControllable, useWatch, type MaybeSignal } from "../../../lib/state";
import { VisuallyHidden } from "../visually-hidden";

// 番号付きの一覧（<ol>）で作る。見た目は steps.css
type StepsContextValue = {
  id: string;
  /** 今の段階（0 から） */
  step: () => number;
  setStep: (step: number) => void;
  linear: boolean;
  /** フォーカスが Content の中にあるか */
  focusInside: RefObject<boolean>;
};

const StepsContext = createContext<StepsContextValue | null>(null);
const ItemContext = createContext(0);

function useSteps() {
  const context = useContext(StepsContext);
  if (!context) throw new Error("Steps の部品は Steps.Root の中に置く");
  return context;
}

const CONTENT = '[data-scope="steps"][data-part="content"]';
const triggerId = (id: string, index: number) => `${id}-trigger-${index}`;

type RootProps = ComponentProps<"div"> & {
  /** 今の段階。0 から数える。段階の数と同じ値にすると、すべて完了になる */
  step?: MaybeSignal<number | undefined>;
  defaultStep?: number;
  onStepChange?: (details: { step: number }) => void;
  /** 標準の true では、段階を表示するだけにする。false にすると、段階を押して移動できる */
  linear?: boolean;
};

function Root({
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  linear = true,
  ...props
}: RootProps) {
  const id = useId();
  const focusInside = useRef(false);
  const [step, setStep] = useControllable(stepProp, defaultStep, (next) =>
    onStepChange?.({ step: next }),
  );
  return (
    <StepsContext.Provider value={{ id, step, setStep, linear, focusInside }}>
      <div {...props} data-scope="steps" data-part="root" />
    </StepsContext.Provider>
  );
}

function List(props: ComponentProps<"ol">) {
  return (
    <ol
      // Safari は、番号の印を消した一覧を、一覧として読み上げない
      role="list"
      {...props}
      data-scope="steps"
      data-part="list"
    />
  );
}

type ItemProps = ComponentProps<"li"> & {
  /** 何番目の段階か（0 から） */
  index: number;
};

function Item({ index, ...props }: ItemProps) {
  const { step } = useSteps();
  return (
    <ItemContext.Provider value={index}>
      <li
        {...props}
        data-complete={computed(() => index < step() ? "" : undefined)}
        data-current={computed(() => index === step() ? "" : undefined)}
        data-scope="steps"
        data-part="item"
      />
    </ItemContext.Provider>
  );
}

/** 番号と名前を囲む。linear では押せないので、ボタンではなく <span> にする */
function Trigger({
  onClick,
  onKeyDown,
  disabled,
  children,
  ...props
}: Omit<ComponentProps<"button">, "id" | "ref">) {
  const { id, step, setStep, linear } = useSteps();
  const index = useContext(ItemContext);
  const shared = {
    ...(props as object),
    id: triggerId(id, index),
    "aria-current": useAttribute(() => (index === step() ? ("step" as const) : undefined)),
    "data-scope": "steps",
    "data-part": "trigger",
    children: (
      <>
        {children}
        <Dynamic>{() => index < step() && <VisuallyHidden>完了</VisuallyHidden>}</Dynamic>
      </>
    ),
  };
  if (linear) return <span {...shared} />;
  return (
    <button
      type="button"
      {...shared}
      disabled={disabled}
      onKeyDown={pressOnce(onKeyDown)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setStep(index);
      }}
    />
  );
}

/** 番号の丸。完了すると、CSS がチェックに替える。順番は一覧の番号として読み上げられるので、ここは読み上げない */
function Indicator(props: ComponentProps<"span">) {
  return <span aria-hidden="true" {...props} data-scope="steps" data-part="indicator" />;
}

type ContentProps = Omit<ComponentProps<"div">, "ref" | "onFocus" | "onBlur"> & {
  /** 中の要素のフォーカスも受け取る */
  onFocus?: (event: FocusEvent<HTMLDivElement>) => void;
  onBlur?: (event: FocusEvent<HTMLDivElement>) => void;
  /** この番号の段階の間だけ表示する（0 から） */
  index: number;
};

/** 段階の中身。名前は、同じ番号の Trigger から付ける */
function Content({ index, onFocus, onBlur, ...props }: ContentProps) {
  const { id, step, focusInside } = useSteps();
  const ref = useRef<HTMLDivElement>(null);
  const isCurrent = () => index === step();

  // 「次へ」を中に置くと、押したボタンが隠れてフォーカスが失われる。新しい中身に移し、段階の一覧も見えるようにする
  useWatch(isCurrent, (current) => {
    if (!current || !focusInside.current) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || active.closest(`${CONTENT}[hidden]`);
    if (!lost) return;
    const content = ref.current!;
    content.focus({ preventScroll: true });
    content
      .closest('[data-scope="steps"][data-part="root"]')
      ?.querySelector('[data-scope="steps"][data-part="list"]')
      ?.scrollIntoView({ block: "nearest" });
  });

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- フォーカスが中にあるかを覚えるだけで、操作は受け付けない
    <div
      role="group"
      aria-labelledby={props["aria-label"] ? undefined : triggerId(id, index)}
      tabindex={-1}
      {...props}
      ref={ref}
      hidden={computed(() => !isCurrent())}
      onFocusIn={(event: FocusEvent<HTMLDivElement>) => {
        // oxlint-disable-next-line react/immutability -- Root の useRef。描画の中では変えない
        focusInside.current = true;
        onFocus?.(event);
      }}
      onFocusOut={(event: FocusEvent<HTMLDivElement>) => {
        const target = event.target as Element;
        // 押したボタンが消えたときの blur は、Hono では届き、React では届かない。中にあったことを残す
        queueMicrotask(() => {
          if (target.isConnected && !document.activeElement?.closest(CONTENT))
            focusInside.current = false;
        });
        onBlur?.(event);
      }}
      data-scope="steps"
      data-part="content"
    />
  );
}

export type StepsProps = RootProps & {
  /** 段階の名前 */
  steps: readonly ReactNode[];
  /** 段階ごとの中身。Steps.Content で書く */
  children?: ReactNode;
};

/** 標準の形の Steps。段階ごとに属性を付ける場合は、Steps.Root から組み立てる */
function StandardSteps({ steps, children, ...props }: StepsProps) {
  return (
    <Root {...props}>
      <List>
        {steps.map((name, index) => (
          <Item key={index} index={index}>
            <Trigger>
              <Indicator>{index + 1}</Indicator>
              <span>{name}</span>
            </Trigger>
          </Item>
        ))}
      </List>
      {children}
    </Root>
  );
}

export const Steps = /* @__PURE__ */ Object.assign(StandardSteps, {
  Root,
  List,
  Item,
  Trigger,
  Indicator,
  Content,
});
