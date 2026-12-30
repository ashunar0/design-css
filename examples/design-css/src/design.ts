// 2 つのデザインを見比べるための切り替え。プロダクトには要らない
const files = import.meta.glob<string>("../designs/*/*.css", {
  query: "?inline",
  import: "default",
  eager: true,
});

export const designs = [
  { id: "paws-and-paths", name: "Paws & Paths" },
  { id: "totality-festival", name: "Totality Festival" },
] as const;

export type DesignId = (typeof designs)[number]["id"];

export type Selection = {
  design: DesignId;
  /** design.css に加えて、部品ごとの CSS も読み込むか */
  parts: boolean;
};

const style = document.head.appendChild(document.createElement("style"));

/** URL の ?design= と ?parts=off を読む。指定がなければ、最初のデザインに部品ごとの CSS を足す */
export function readSelection(): Selection {
  const params = new URLSearchParams(location.search);
  const design = designs.find(({ id }) => id === params.get("design")) ?? designs[0];
  return { design: design.id, parts: params.get("parts") !== "off" };
}

export function applySelection({ design, parts }: Selection) {
  const folder = `../designs/${design}/`;
  style.textContent = Object.keys(files)
    .filter((path) => path === `${folder}design.css` || (parts && path.startsWith(folder)))
    .map((path) => files[path])
    .join("\n");
  const url = new URL(location.href);
  url.searchParams.set("design", design);
  url.searchParams.set("parts", parts ? "on" : "off");
  history.replaceState(null, "", url);
}
