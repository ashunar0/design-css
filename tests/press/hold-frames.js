import { vi } from "vitest";

/** 負荷が高いときと同じく、次のフレームを遅らせる。戻り値の関数で、遅らせた分を動かす */
export function holdFrames() {
  const frames = new Map();
  const { requestAnimationFrame } = window;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((run) => {
    const id = -1 - frames.size;
    frames.set(id, run);
    return id;
  });
  const cancel = vi
    .spyOn(window, "cancelAnimationFrame")
    .mockImplementation((id) => void frames.set(id, () => {}));
  return () => {
    window.requestAnimationFrame.mockRestore();
    cancel.mockRestore();
    requestAnimationFrame((time) => frames.forEach((run) => run(time)));
  };
}
