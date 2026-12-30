/** @jsxImportSource hono/jsx */
// Zag.js の Select を、design-css を使わずに Hono で動かす例
import * as select from "@zag-js/select";
import { useId } from "hono/jsx";
import { computed, type ReadonlySignal } from "hono/jsx/signal";
import {
  normalizeProps,
  useMachine,
  useSpreadProps,
  type MaybeSignal,
  type PropTypes,
} from "zag-hono-jsx";

type Api = ReadonlySignal<select.Api<PropTypes, string>>;

export function Select({
  label,
  items,
  value,
  onValueChange,
}: {
  label: string;
  items: string[];
  value?: MaybeSignal<string[]>;
  onValueChange?: (value: string[]) => void;
}) {
  const service = useMachine(select.machine, {
    id: useId(),
    collection: select.collection({ items }),
    value,
    onValueChange: (details) => onValueChange?.(details.value),
  });
  const api: Api = computed(() => select.connect(service, normalizeProps));
  const text = computed(() => api.value.valueAsString || "選択してください");

  return (
    <div {...useSpreadProps(() => api.value.getRootProps())}>
      <label {...useSpreadProps(() => api.value.getLabelProps())}>{label}</label>
      <button {...useSpreadProps(() => api.value.getTriggerProps())}>{text}</button>
      <div {...useSpreadProps(() => api.value.getPositionerProps())}>
        <ul {...useSpreadProps(() => api.value.getContentProps())}>
          {items.map((item) => (
            <Item key={item} api={api} item={item} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function Item({ api, item }: { api: Api; item: string }) {
  return <li {...useSpreadProps(() => api.value.getItemProps({ item }))}>{item}</li>;
}
