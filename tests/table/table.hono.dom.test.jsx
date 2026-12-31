// Hono 版だけの確認。signal をそのまま渡したとき、コンポーネントを描き直さない
import { mount } from "#lib";
import { Table } from "#ui/table";
import { signal } from "hono/jsx/signal";
import { expect, test } from "vitest";
import { nextFrame } from "./helpers";

test("行の選択と並べ替えの向きに signal を渡すと、描き直さずに反映する", async () => {
  const [selected, direction] = [signal(false), signal("asc")];
  const element = mount(() => (
    <Table.Root>
      <Table.Header>
        <Table.Row>
          <Table.SortableHead direction={direction} onSort={() => (direction.value = "desc")}>
            番号
          </Table.SortableHead>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        <Table.Row selected={selected}>
          <Table.Cell>INV-1</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table.Root>
  ));
  const state = () => [
    element.querySelector("tbody tr")?.hasAttribute("data-selected"),
    element.querySelector("th")?.getAttribute("aria-sort"),
  ];
  await expect.poll(state).toEqual([false, "ascending"]);
  // 表示した直後に消すと、消したあとに計測が動いてエラーになる
  await nextFrame();
  expect(window.renderNames).toContain("Row");
  window.renderNames = [];

  selected.value = true;
  element.querySelector("th button").click();
  await expect.poll(state).toEqual([true, "descending"]);
  selected.value = false;
  direction.value = undefined;
  await expect.poll(state).toEqual([false, null]);
  expect(window.renderNames).toEqual([]);
});
