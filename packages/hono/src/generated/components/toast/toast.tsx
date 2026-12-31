/** @jsxImportSource hono/jsx */
// packages/react/src/components/toast/toast.tsx から作ったファイル。直接編集しない（pnpm build:hono）
import { computed } from "hono/jsx/signal";
import { Dynamic } from "../../../lib/state";
import * as toast from "@zag-js/toast";
import { useState } from "hono/jsx";
import { useSyncExternalStore } from "../../../lib/effects";
import type { ReactNode } from "../../../jsx";
import { createPortal } from "hono/jsx/dom";
import { read, useComputed, useWatch, type MaybeSignal } from "../../../lib/state";
import { Part, useMachine } from "../../../lib/zag";
import { Button } from "../button";
import { Icon } from "../icon";
import { IconButton } from "../icon-button";
import { Spinner } from "../spinner";
import { passivePopover } from "../top-layer";
import {
  createForRuntime,
  createToastHost,
  keepElements,
  placeToastHost,
} from "@design-css/core/internal";

// 動きは Zag.js、見た目は toast.css、表示する場所は toast-behavior.ts

type ToastOptions = toast.Options<ReactNode>;

function createNeutralToaster() {
  // duration を渡さないと、Zag.js は成功だけを 2 秒で消す。処理中（loading）は、渡しても消えない
  const store = toast.createStore<ReactNode>({
    placement: "bottom-end",
    max: 3,
    duration: 5000,
    // 下端からの距離は、下部にメニューを固定する画面で使う側が変える。残りは Zag.js の標準と同じ値
    offsets: {
      top: "1rem",
      right: "1rem",
      bottom: "var(--ui-toast-offset-bottom, 1rem)",
      left: "1rem",
    },
  });

  // Zag.js は、type を省略すると info にし、type: undefined を渡すと例外で画面全体が消える
  const create: typeof store.create = ({ type, ...data }) => {
    // 表示中のものを id で指すと更新になる。type がなければ、今の type を残す
    const isUpdate = data.id !== undefined && store.isVisible(data.id);
    return store.create(
      isUpdate && type === undefined ? data : { ...data, type: type ?? "neutral" },
    );
  };

  const update: typeof store.update = (id, data) =>
    typeof data === "function" ? store.update(id, data) : create({ ...data, id });

  return {
    ...store,
    create,
    update,
    getVisibleToasts: () => store.getVisibleToasts().map(keepElements),
    subscribe: (listener: (toast: ToastOptions) => void) =>
      store.subscribe((toast) => listener(keepElements(toast))),
  };
}

/**
 * どこからでも toaster.success({ title }) のように呼ぶ。type を省略すると、アイコンのない neutral になる。
 * サーバーで呼んでも何も表示されない
 */
export const toaster = createForRuntime(createNeutralToaster);

const subscribeNothing = () => () => {};

type ToasterProps = {
  /** 通知の一覧の名前。読み上げに使う */
  label?: MaybeSignal<string>;
  /** 閉じるボタンの名前。読み上げに使う */
  closeLabel?: MaybeSignal<string>;
};

/** 閉じるボタン。名前が変わったときに、通知ごと描き直さないように分けている */
function CloseButton({ api, label }: { api: () => toast.Api; label: MaybeSignal<string> }) {
  const name = read(label);
  return (
    <div data-scope="toast" data-part="close">
      <Part as="button" zag={() => api().getCloseTriggerProps()} asChild>
        <IconButton label={name} size="xs">
          <Icon>
            {/* Lucide の X と同じ形 */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width={2}
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </Icon>
        </IconButton>
      </Part>
    </div>
  );
}

/** 1 つの通知。表示時間と閉じる動きは、通知ごとに持つ */
function Item({
  value: { title, description, action, ...value },
  index,
  group,
  closeLabel,
}: {
  value: ToastOptions;
  index: number;
  /** 一覧の状態を読む。並ぶ位置は、ほかの通知の高さで決まる */
  group: () => { service: toast.GroupService };
  closeLabel: MaybeSignal<string>;
}) {
  const api = useMachine(toast.machine, toast.connect, () => ({
    ...value,
    // Zag.js は、題名と説明があるかだけを見る。要素を渡すと、描き直すたびに中まで複製する
    title: !!title,
    description: !!description,
    action: action && { label: "", onClick: action.onClick },
    index,
    parent: group().service,
  }));
  return (
    <Part as="div" zag={() => api().getRootProps()} data-scope="toast" data-part="root">
      {/* 重なった通知の間をマウスが通っても、離れたとみなさないための透明な要素 */}
      <Part as="div" zag={() => api().getGhostBeforeProps()} />
      {value.type === "loading" ? (
        // 処理中であることは、title が読み上げられて伝わる
        <span data-scope="toast" data-part="icon" aria-hidden="true">
          <Spinner />
        </span>
      ) : (
        // 絵柄は、root の data-type を見て CSS が描く
        <span data-scope="toast" data-part="icon" />
      )}
      <div data-scope="toast" data-part="body">
        {title ? (
          <Part as="div" zag={() => api().getTitleProps()}>
            {title}
          </Part>
        ) : null}
        {description ? (
          <Part as="div" zag={() => api().getDescriptionProps()}>
            {description}
          </Part>
        ) : null}
      </div>
      {action ? (
        <div data-scope="toast" data-part="action">
          <Part as="button" zag={() => api().getActionTriggerProps()} asChild>
            <Button emphasis="outline" size="sm">
              {action.label}
            </Button>
          </Part>
        </div>
      ) : null}
      {value.closable !== false ? <CloseButton api={api} label={closeLabel} /> : null}
      <Part as="div" zag={() => api().getGhostAfterProps()} />
    </Part>
  );
}

/** 通知の一覧。並び順と、マウスやフォーカスがある間の一時停止は、ここでまとめて持つ */
function Group({ label, closeLabel }: Required<ToasterProps>) {
  const group = useMachine(
    toast.group.machine,
    (service, normalize) => ({
      service,
      api: toast.group.connect(service, normalize),
    }),
    () => ({ store: toaster }),
  );
  const toasts = useComputed(() => group().api.getToasts());
  return (
    <Part
      as="div"
      zag={() => group().api.getGroupProps()}
      // label で渡すと、英語で位置とショートカットキーが付くので、aria-label で渡す
      aria-label={computed(() => read(label))}
      popover="manual"
      {...passivePopover}
    >
      <Dynamic>{() => toasts().map((value, index) => (
        <Item key={value.id} value={value} index={index} group={group} closeLabel={closeLabel} />
      ))}</Dynamic>
    </Part>
  );
}

/** toaster で出した通知を表示する。アプリに 1 つだけ置く */
export function Toaster({ label = "通知", closeLabel = "通知を閉じる" }: ToasterProps) {
  const [host] = useState(createToastHost);
  const isClient = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  // isClient が false の間は中身がまだないので、描いたあとに置く
  useWatch(
    () => isClient,
    (isReady) => {
      if (host && isReady) return placeToastHost(host);
    },
  );
  if (!host || !isClient) return null;
  return createPortal(<Group label={label} closeLabel={closeLabel} />, host);
}
