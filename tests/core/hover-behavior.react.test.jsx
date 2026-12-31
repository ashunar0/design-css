// Tooltip を表示するかの判定。React 版と Hono 版で同じものを使うので、React 版の環境で 1 回だけ動かす
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vitest";
import { createHoverBehavior } from "../../packages/core/src/popup/hover-behavior";
import { pressLikeSafari } from "../lib/composition.js";

beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
afterEach(() => void vi.useRealTimers());

const OPEN = 400;
const CLOSE = 150;
/** 状態を持つ、画面のない Tooltip */
function create() {
  const behavior = createHoverBehavior();
  const state = { open: false, disabled: false };
  const update = (next) => {
    Object.assign(state, next);
    const setOpen = (open) => update({ open });
    behavior.update({ ...state, setOpen, openDelay: OPEN, closeDelay: CLOSE });
  };
  update({});
  onTestFinished(behavior.dispose);
  const pointer = (pointerType) => new PointerEvent("pointerenter", { pointerType });
  return {
    state,
    update,
    enter: (type = "mouse") => behavior.onPointerEnter(pointer(type)),
    leave: () => behavior.onPointerLeave(pointer("mouse")),
  };
}

test("待ってから表示し、離れてすぐ説明の上に移れば消えない", () => {
  const { state, enter, leave } = create();
  enter();
  vi.advanceTimersByTime(OPEN - 1);
  expect(state.open).toBe(false);
  vi.advanceTimersByTime(1);
  expect(state.open).toBe(true);
  leave();
  vi.advanceTimersByTime(CLOSE - 1);
  enter();
  vi.advanceTimersByTime(1000);
  expect(state.open).toBe(true);
  leave();
  vi.advanceTimersByTime(CLOSE);
  expect(state.open).toBe(false);
});

test("表示中に別のボタンへ移ると、待たずに切り替える", () => {
  const [first, second] = [create(), create()];
  first.enter();
  vi.advanceTimersByTime(OPEN);
  second.enter();
  vi.advanceTimersByTime(0);
  expect([first.state.open, second.state.open]).toEqual([false, true]);
});

test("タッチと、無効の間は表示しない。表示中に無効にすると消える", () => {
  const { state, enter, update } = create();
  enter("touch");
  vi.advanceTimersByTime(1000);
  expect(state.open).toBe(false);
  enter();
  vi.advanceTimersByTime(OPEN);
  expect(state.open).toBe(true);
  update({ disabled: true });
  expect(state.open).toBe(false);
  enter();
  vi.advanceTimersByTime(1000);
  expect(state.open).toBe(false);
});

// c831d2f: Safari で日本語の変換を取り消す Esc で消えた
test("Esc で消える。日本語の変換を取り消す Esc では消えない", () => {
  const { state, enter } = create();
  enter();
  vi.advanceTimersByTime(OPEN);
  pressLikeSafari(document.body, "Escape");
  expect(state.open).toBe(true);
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  expect(state.open).toBe(false);
});
