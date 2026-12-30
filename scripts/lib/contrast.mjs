// デザインの CSS の変数を、色の値になるまでたどり、コントラスト比（WCAG 2）を計算する
import valueParser from "postcss-value-parser";

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const number = (text, percent = 1) =>
  text.endsWith("%") ? (parseFloat(text) / 100) * percent : parseFloat(text);

/** 色の値を、輝度の計算に使う linear sRGB の配列にする。読めない書き方なら undefined */
function parseColor(value) {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
    return [0, 2, 4].map((i) => toLinear(parseInt(full.slice(i, i + 2), 16) / 255));
  }
  const oklch = value.match(/^oklch\(([\d.]+%?) ([\d.]+%?) ([\d.]+)(?:deg)?\)$/);
  if (!oklch) return;
  const l = number(oklch[1]);
  const c = number(oklch[2], 0.4);
  const h = (parseFloat(oklch[3]) * Math.PI) / 180;
  const [a, b] = [c * Math.cos(h), c * Math.sin(h)];
  const [L, M, S] = [
    l + 0.3963377774 * a + 0.2158037573 * b,
    l - 0.1055613458 * a - 0.0638541728 * b,
    l - 0.0894841775 * a - 1.291485548 * b,
  ].map((x) => x ** 3);
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((x) => Math.min(1, Math.max(0, x)));
}

/** "var(--ui-…)" や色の値を、linear sRGB にする。変数は values（名前 → 値の Map）でたどる */
export function resolveColor(value, values, depth = 0) {
  const [node, ...rest] = valueParser(value.trim()).nodes;
  if (depth > 20 || rest.length || node?.type !== "function" || node.value !== "var")
    return parseColor(value.trim());
  const next = values.get(node.nodes[0].value);
  return next && resolveColor(next, values, depth + 1);
}

/** 2 つの色のコントラスト比 */
export function contrast(one, other) {
  const [light, dark] = [one, other]
    .map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b)
    .sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
