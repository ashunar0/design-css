/** @jsxImportSource hono/jsx */
import { render } from "hono/jsx/dom";
import { signal, type Signal } from "hono/jsx/signal";
// 書体のファイルは、デザインの CSS ではなくページが読み込む（hisui が使う）
import "@fontsource-variable/wix-madefor-text";
import "@design-css/styles/styles.css";
import "../demo.css";
import { Button } from "@design-css/hono";
import {
  applyDesign,
  designs,
  readUrl,
  themes,
  writeUrl,
  type DesignName,
  type ThemeName,
} from "../design";
import { InvoicesPage } from "./invoices";

const initial = readUrl();
const design = signal<DesignName>(initial.design);
const theme = signal<ThemeName>(initial.theme);
applyDesign(design.value, theme.value);

const change = () => {
  applyDesign(design.value, theme.value);
  writeUrl("invoices", design.value, theme.value);
};

function Switcher<T extends string>({
  label,
  options,
  value,
}: {
  label: string;
  options: [T, string][];
  value: Signal<T>;
}) {
  return (
    <div class="switcher" role="group" aria-label={label}>
      <span>{label}</span>
      {options.map(([name, text]) => (
        <Button
          key={name}
          size="sm"
          emphasis={name === value.value ? "solid" : "outline"}
          aria-pressed={name === value.value ? "true" : "false"}
          onClick={() => {
            value.value = name;
            change();
          }}
        >
          {text}
        </Button>
      ))}
    </div>
  );
}

render(
  <>
    <header class="header">
      <Switcher
        label="デザイン"
        options={Object.entries(designs).map(([name, { label }]) => [name as DesignName, label])}
        value={design}
      />
      <Switcher
        label="テーマ"
        options={Object.entries(themes) as [ThemeName, string][]}
        value={theme}
      />
    </header>
    <main>
      <InvoicesPage />
    </main>
  </>,
  document.getElementById("root")!,
);
