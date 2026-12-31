// 各コンポーネントの scenes.jsx のうち、props を受け取らないものを、すべてサーバーの HTML にする
import { toHtml } from "#server";

const files = import.meta.glob("../*/scenes.jsx", { eager: true });

export const samples = Object.fromEntries(
  Object.entries(files).flatMap(([file, scenes]) =>
    Object.entries(scenes)
      .filter(([name, Scene]) => /^[A-Z]/.test(name) && Scene.length === 0)
      .map(([name, Scene]) => [`${file.split("/")[1]} ${name}`, toHtml(Scene)]),
  ),
);
