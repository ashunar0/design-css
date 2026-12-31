// 一覧などを、描くか、隠すか（lib/use-presence.ts）
import { mount } from "#lib";
import { usePresence } from "#presence";
import { useValue } from "#state";
import { expect, test, vi } from "vitest";

/** 中身の状態。"なし" は、描いていない */
const content = () => {
  const element = document.querySelector("p");
  return element ? (element.hidden ? "隠れている" : "見える") : "なし";
};
const toggle = () => document.querySelector("button").click();
const isOpen = () => document.querySelector("button").textContent;

const show = (options) =>
  mount(function Panel() {
    const [open, setOpen] = useValue(false);
    const presence = usePresence(open, options);
    return (
      <div>
        <button type="button" onClick={() => setOpen(!open())}>
          {open() ? "開" : "閉"}
        </button>
        {presence.isMounted() && <p hidden={presence.hidden()}>中身</p>}
      </div>
    );
  });

test.each([
  ["指定なしは、描いたまま隠す", {}, "隠れている", "隠れている"],
  ["lazyMount は、初めて開くまで描かない", { lazyMount: true }, "なし", "隠れている"],
  ["unmountOnExit は、閉じると消す", { unmountOnExit: true }, "隠れている", "なし"],
])("%s", async (_, options, before, after) => {
  show(options);
  await expect.poll(content).toBe(before);
  toggle();
  await expect.poll(content).toBe("見える");
  toggle();
  await expect.poll(content).toBe(after);
});

test("閉じた次のフレームまで隠さない。Dialog が、一覧から戻り先を探せるようにするため", async () => {
  show();
  await expect.poll(content).toBe("隠れている");
  toggle();
  await expect.poll(content).toBe("見える");

  const frames = [];
  vi.stubGlobal("requestAnimationFrame", (run) => frames.push(run));
  try {
    toggle();
    await expect.poll(() => [isOpen(), frames.length]).toEqual(["閉", 1]);
    expect(content()).toBe("見える");
    frames[0]();
    await expect.poll(content).toBe("隠れている");
  } finally {
    vi.unstubAllGlobals();
  }
});
