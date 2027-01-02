// つまみの制限と、押した位置の割り当て。DOM を使わないので、Node.js だけで動かす
import { expect, test } from "vitest";
import { hitRatios, moveThumb, toRatio } from "../../packages/core/src/slider/slider-behavior";

const scale = { min: 0, max: 100 };

test("つまみは、隣のつまみと同じ値までしか動かない", () => {
  expect(moveThumb([20, 80], 0, 90)).toEqual([80, 80]);
  expect(moveThumb([20, 80], 1, 10)).toEqual([20, 20]);
  expect(moveThumb([20], 0, 90)).toEqual([90]);
});

test("隣のつまみとの真ん中で分ける。同じ値に重なっても、左と右に分かれる", () => {
  expect(hitRatios([20, 80], 0, scale)).toEqual({ from: -1, to: 0.5 });
  expect(hitRatios([20, 80], 1, scale)).toEqual({ from: 0.5, to: 2 });
  expect(hitRatios([100, 100], 0, scale)).toEqual({ from: -1, to: 1 });
  expect(hitRatios([20], 0, scale)).toEqual({ from: -1, to: 2 });
});

test("範囲の外の値は端に置き、min と max が同じでも計算できる", () => {
  expect([-10, 25, 120].map((value) => toRatio(value, scale))).toEqual([0, 0.25, 1]);
  expect(toRatio(5, { min: 5, max: 5 })).toBe(0);
});
