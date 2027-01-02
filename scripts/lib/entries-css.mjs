// styles.css が読み込む CSS のセレクタを調べる。scripts/build-entries.mjs で使う
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";
import valueParser from "postcss-value-parser";

const text = (nodes) => valueParser.stringify(nodes);
/** , で分ける */
const split = (nodes) => {
  const parts = [[]];
  for (const node of nodes)
    if (node.type === "div" && node.value === ",") parts.push([]);
    else parts.at(-1).push(node);
  return parts;
};
const pseudoOf = (nodes, i) =>
  /:([\w-]+)$/.exec(`${nodes[i - 1]?.value ?? ""}${nodes[i].value}`)?.[1];

/** :is() などの候補を 1 つずつに分け、それぞれに必要な data-scope を返す。:not() の中は条件に数えない */
const branchesOf = (nodes) => {
  const parts = split(nodes);
  if (parts.length > 1) return parts.flatMap(branchesOf);
  let results = [[]];
  let own = "";
  for (const [i, node] of nodes.entries()) {
    if (node.type !== "function") own += text(node);
    else if (/^(is|where|has)$/.test(pseudoOf(nodes, i)))
      results = results.flatMap((done) => branchesOf(node.nodes).map((more) => [...done, ...more]));
  }
  const scopes = [...own.matchAll(/data-scope=["']?([\w-]+)/g)].map((match) => match[1]);
  return results.map((done) => [...done, ...scopes]);
};

/** 詳細度。class や属性の数 × 1000 + 要素の数。id は使わない */
const specificity = (nodes) => {
  let total = 0;
  let own = "";
  for (const [i, node] of nodes.entries()) {
    if (node.type !== "function") own += text(node);
    else {
      const name = pseudoOf(nodes, i);
      if (/^(is|not|has)$/.test(name)) total += Math.max(...split(node.nodes).map(specificity));
      else if (name !== "where") total += 1000;
      own = own.replace(/:[\w-]*$/, " ");
    }
  }
  total += 1000 * (own.match(/\[[^\]]*\]|\.[\w-]+|(?<!:):(?!:)[\w-]+/g)?.length ?? 0);
  return (
    total +
    (own.replace(/\[[^\]]*\]|::?[\w-]+/g, " ").match(/(?<![.\w-])[a-z][\w-]*/gi)?.length ?? 0) +
    (own.match(/::/g)?.length ?? 0)
  );
};

/** スタイルを当てる要素。「data-scope data-part 擬似要素」の形で、:is() の候補ごとに返す */
const targetsOf = (nodes) => {
  const last = nodes.findLastIndex((node) => node.type === "space" || /^[>+~]$/.test(node.value));
  let results = [""];
  for (const [i, node] of nodes.entries()) {
    if (i <= last) continue;
    if (node.type !== "function") results = results.map((e) => e + text(node));
    else if (/^(is|where)$/.test(pseudoOf(nodes, i))) {
      const options = split(node.nodes).flatMap(targetsOf);
      results = results.flatMap((e) => options.map((option) => `${e}${option}`));
    }
  }
  return results;
};
const elementOf = (target) => {
  const read = (name) => new RegExp(`${name}=["']?([\\w-]+)`).exec(target)?.[1] ?? "*";
  return `${read("data-scope")} ${read("data-part")} ${/::[\w-]+/.exec(target)?.[0] ?? ""}`.trim();
};

/** コンポーネントの値を定義するルール */
const isDefinition = (rule) => /^:root,\s*\[data-theme\]$/.test(rule.selector ?? "");

/** @returns styles.css が読み込むファイルと、その中のルール */
export function readSheets(dir, stylesCss) {
  const sheets = new Map();
  /** コンポーネントの値（--ui-button-radius など）→ 定義しているファイル */
  const owners = new Map();
  for (const [, path] of stylesCss.matchAll(/^@import "(.+)";$/gm)) {
    const rules = [];
    const uses = new Set();
    const root = postcss.parse(readFileSync(join(dir, path), "utf8"));
    if (path.startsWith("./components/"))
      root.walkDecls((decl) => {
        if (isDefinition(decl.parent) && decl.prop.startsWith("--ui-")) owners.set(decl.prop, path);
        for (const [, name] of decl.value.matchAll(/var\(\s*(--ui-[\w-]+)/g)) uses.add(name);
      });
    root.walkRules((rule) => {
      // 値の定義には data-scope の条件がない。どの画面に必要かは、ほかのルールで決める
      if (path.startsWith("./components/") && isDefinition(rule)) return;
      let layer;
      let selector = rule.selector;
      for (let up = rule.parent; up; up = up.parent) {
        if (up.name === "keyframes") return;
        if (up.name === "layer") layer = up.params;
        if (up.type === "rule") selector = selector.replaceAll("&", `:is(${up.selector})`);
      }
      const nodes = valueParser(selector).nodes;
      rules.push({ rule, layer, selector, branches: branchesOf(nodes), nodes });
    });
    sheets.set(path, {
      rules,
      /** ほかのファイルで定義した値を使っているとき、そのファイル */
      dependencies: () => [...uses].map((name) => owners.get(name)).filter((e) => e && e !== path),
      /** scopes だけがある画面に、このファイルのルールが当てはまる要素がありうるか */
      matches: (scopes) =>
        rules.some(({ branches }) => branches.some((e) => e.every((scope) => scopes.has(scope)))),
    });
  }
  return sheets;
}

/** 同じ値を決めるプロパティかどうか。padding と padding-inline-start など */
const overlaps = (a, b) => {
  if (a.startsWith("--") || b.startsWith("--")) return a === b;
  const read = (prop) => {
    const [, family, axis, side, kind] =
      /^(.*?)(?:-(block|inline))?(?:-(start|end))?(?:-(width|color|style))?$/.exec(
        prop
          .replace(/^(top|bottom|left|right)$/, "inset-$1")
          .replace(/-top\b/, "-block-start")
          .replace(/-bottom\b/, "-block-end")
          .replace(/-left\b/, "-inline-start")
          .replace(/-right\b/, "-inline-end"),
      );
    return { family, axis, side, kind };
  };
  const [x, y] = [read(a), read(b)];
  if (x.family !== y.family) return a.startsWith(`${b}-`) || b.startsWith(`${a}-`);
  return ["axis", "side", "kind"].every((key) => !x[key] || !y[key] || x[key] === y[key]);
};

/**
 * 同じ要素の同じプロパティを、違うファイルから、同じレイヤーと同じ詳細度で決めている指定。
 * 値が違うと、コンポーネントごとの CSS を読み込む順番で見た目が変わる
 */
export function conflicts(sheets) {
  const found = [];
  const byElement = new Map();
  for (const [path, { rules }] of sheets)
    for (const { rule, layer, nodes } of rules)
      for (const part of split(nodes)) {
        const weight = specificity(part);
        for (const element of new Set(targetsOf(part).map(elementOf)))
          rule.each((decl) => {
            if (decl.type !== "decl") return;
            const key = `${layer} ${element} ${weight} ${decl.important ?? ""}`;
            if (!byElement.has(key)) byElement.set(key, []);
            byElement.get(key).push({ path, decl, element });
          });
      }
  for (const list of byElement.values())
    for (const [i, a] of list.entries())
      for (const b of list.slice(i + 1))
        if (
          a.path !== b.path &&
          overlaps(a.decl.prop, b.decl.prop) &&
          !(a.decl.prop === b.decl.prop && a.decl.value === b.decl.value)
        )
          found.push(
            `${a.element} の ${b.decl.prop} が、読み込む順番で変わる（${[a, b].map((e) => `${e.path}:${e.decl.source.start.line}`).join(" と ")}。詳細度を変える）`,
          );
  return found;
}
