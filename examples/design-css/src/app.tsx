import { useState } from "react";
import { Button } from "@design-css/react";
import { applySelection, designs, readSelection, type Selection } from "./design";
import { Offices } from "./offices";

export function App() {
  const [selection, setSelection] = useState(readSelection);
  const change = (next: Partial<Selection>) => {
    const changed = { ...selection, ...next };
    applySelection(changed);
    setSelection(changed);
  };
  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl flex-wrap justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Switcher
            label="デザイン"
            options={designs.map(({ id, name }) => ({ value: id, name }))}
            value={selection.design}
            onChange={(design) => change({ design })}
          />
          <Switcher
            label="読み込む CSS"
            options={[
              { value: false, name: "design.css のみ" },
              { value: true, name: "部品の CSS を追加" },
            ]}
            value={selection.parts}
            onChange={(parts) => change({ parts })}
          />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Offices />
      </main>
    </>
  );
}

type SwitcherProps<T> = {
  label: string;
  options: { value: T; name: string }[];
  value: T;
  onChange: (value: T) => void;
};

function Switcher<T>({ label, options, value, onChange }: SwitcherProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button
          key={option.name}
          size="sm"
          emphasis={option.value === value ? "subtle" : "ghost"}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.name}
        </Button>
      ))}
    </div>
  );
}
