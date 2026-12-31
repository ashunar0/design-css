import { onTestFinished, vi } from "vitest";

/** 一覧を最前面に出した瞬間の場所を、出した順に記録する。Zag.js は、次のフレームで位置を決める */
export function watchFirstPlace() {
  const places = [];
  const { showPopover } = HTMLElement.prototype;
  const spy = vi.spyOn(HTMLElement.prototype, "showPopover").mockImplementation(function (...args) {
    showPopover.apply(this, args);
    places.push(this.getBoundingClientRect().bottom <= 0 ? "画面の外" : "画面の中");
  });
  onTestFinished(() => spy.mockRestore());
  return places;
}
