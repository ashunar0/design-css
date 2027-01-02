// Kbd の見本。React 版と Hono 版の両方で使う
import { Kbd } from "#ui/kbd";
import { Menu } from "#ui/menu";
import { Tooltip } from "#ui/tooltip";
import { classes } from "../html/router-link";

export const Keys = () => (
  <p>
    <Kbd {...classes("own")} title="Command">
      ⌘
    </Kbd>{" "}
    <Kbd>K</Kbd> で検索
  </p>
);

/** 同じ内容で、Kbd を置いたものと置かないもの */
export const InMenu = () => (
  <Menu.Root>
    <Menu.Trigger>編集</Menu.Trigger>
    <Menu.Content>
      <Menu.Item value="plain">名前を変更</Menu.Item>
      <Menu.Item value="undo">
        元に戻す <Kbd>⌘</Kbd>
        <Kbd>Z</Kbd>
      </Menu.Item>
    </Menu.Content>
  </Menu.Root>
);

export const InTooltip = () => (
  <div>
    {["標準", "キー付き"].map((label) => (
      <Tooltip.Root key={label}>
        <Tooltip.Trigger>{label}</Tooltip.Trigger>
        <Tooltip.Content>検索 {label === "標準" ? null : <Kbd>K</Kbd>}</Tooltip.Content>
      </Tooltip.Root>
    ))}
  </div>
);
