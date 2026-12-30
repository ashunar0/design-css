import { effect, signal } from "hono/jsx/signal";

// 2 つのデザインを見比べるための切り替え。プロダクトには要らない。
// CSS は React 版と同じファイルを読み込む
const files = import.meta.glob<string>("../../design-css/designs/*/*.css", {
  query: "?inline",
  import: "default",
  eager: true,
});

export const designs = [
  { id: "paws-and-paths", name: "Paws & Paths" },
  { id: "totality-festival", name: "Totality Festival" },
] as const;

export type DesignId = (typeof designs)[number]["id"];

// URL の ?design= と ?parts=off を読む。指定がなければ、最初のデザインに部品ごとの CSS を足す
const params = new URLSearchParams(location.search);

export const design = signal<DesignId>(
  (designs.find(({ id }) => id === params.get("design")) ?? designs[0]).id,
);
/** design.css に加えて、部品ごとの CSS も読み込むか */
export const parts = signal(params.get("parts") !== "off");

const style = document.head.appendChild(document.createElement("style"));

effect(() => {
  const folder = `../../design-css/designs/${design.value}/`;
  const isAll = parts.value;
  style.textContent = Object.keys(files)
    .filter((path) => path === `${folder}design.css` || (isAll && path.startsWith(folder)))
    .map((path) => files[path])
    .join("\n");
  const url = new URL(location.href);
  url.searchParams.set("design", design.value);
  url.searchParams.set("parts", isAll ? "on" : "off");
  history.replaceState(null, "", url);
});
