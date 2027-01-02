// ToggleGroup の見本。React 版と Hono 版の両方で使う
import { useState } from "#jsx";
import { ToggleGroup } from "#ui/toggle-group";

const Items = ({ names = ["月", "火", "水"] }) =>
  names.map((name) => (
    <ToggleGroup.Item key={name} value={name}>
      {name}
    </ToggleGroup.Item>
  ));

export const Single = () => (
  <ToggleGroup.Root aria-label="曜日" size="sm" defaultValue={["月"]}>
    <Items />
  </ToggleGroup.Root>
);
export const Multiple = () => (
  <ToggleGroup.Root aria-label="曜日" multiple defaultValue={["月"]}>
    <Items />
  </ToggleGroup.Root>
);
export const Disabled = () => (
  <div>
    <ToggleGroup.Root aria-label="全部" disabled>
      <Items />
    </ToggleGroup.Root>
    <ToggleGroup.Root aria-label="一部">
      <ToggleGroup.Item value="a" disabled>
        無効
      </ToggleGroup.Item>
      <ToggleGroup.Item value="b" label="検索">
        <svg viewBox="0 0 24 24" />
      </ToggleGroup.Item>
    </ToggleGroup.Root>
  </div>
);

export function Controlled() {
  const [value, setValue] = useState([]);
  return (
    <div>
      <ToggleGroup.Root
        aria-label="曜日"
        multiple
        value={value}
        // 2 つまで
        onValueChange={(details) => details.value.length <= 2 && setValue(details.value)}
      >
        <Items />
      </ToggleGroup.Root>
      <output>{value.join()}</output>
    </div>
  );
}
