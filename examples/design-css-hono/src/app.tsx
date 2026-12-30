import type { Signal } from "hono/jsx/signal";
import { Button } from "@design-css/hono";
import { design, designs, parts } from "./design";
import { Offices } from "./offices";

export function App() {
  return (
    <>
      <header class="border-b border-border">
        <div class="mx-auto flex max-w-3xl flex-wrap justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Switcher
            label="デザイン"
            options={designs.map(({ id, name }) => ({ value: id, name }))}
            value={design}
          />
          <Switcher
            label="読み込む CSS"
            options={[
              { value: false, name: "design.css のみ" },
              { value: true, name: "部品の CSS を追加" },
            ]}
            value={parts}
          />
        </div>
      </header>
      <main class="mx-auto max-w-3xl px-4 py-10">
        <Offices />
      </main>
    </>
  );
}

type SwitcherProps<T> = {
  label: string;
  options: { value: T; name: string }[];
  value: Signal<T>;
};

function Switcher<T>({ label, options, value }: SwitcherProps<T>) {
  return (
    <div role="group" aria-label={label} class="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button
          key={option.name}
          size="sm"
          emphasis={option.value === value.value ? "subtle" : "ghost"}
          aria-pressed={option.value === value.value ? "true" : "false"}
          onClick={() => (value.value = option.value)}
        >
          {option.name}
        </Button>
      ))}
    </div>
  );
}
