// 部品の CSS に値の直書きがないこと、デザインの design.css が共通の変数だけで書かれていることを検査する。
// 部品の値（--ui-button-* など）は、部品の CSS の :root, [data-theme] で定義する
//   pnpm check:css
// 例外は、宣言の直前に「check-css: allow 理由」とコメントを書く
import { readdirSync, readFileSync } from "node:fs";
import postcss from "postcss";
import valueParser from "postcss-value-parser";
import { runnerImport } from "vite";
import { contrast, resolveColor } from "./lib/contrast.mjs";

const { emphases } = (await runnerImport("./packages/core/src/emphasis.ts")).module;

const STYLES = "packages/styles";
const ORDER_FILE = `${STYLES}/styles.css`;
const TEMPLATE = `${STYLES}/design.template.css`;
const DEFAULTS = `${STYLES}/defaults.css`;
const PAGE_CSS = `${STYLES}/page.css`;
const TAILWIND = `${STYLES}/tailwind.css`;
const UTILITY_VARS = new Set([
  // Zag.js が Toast の group と root に入れる値
  "--opacity",
  "--viewport-offset-left",
  "--viewport-offset-right",
  "--x",
  "--y",
  "--ui-dialog-scrollbar-width", // JS が入れる値
  "--ui-table-viewport-width", // 同上
  "--ui-table-pin-2", // 同上
  "--ui-table-pin-3", // 同上
  "--ui-field-optional-text", // 利用側が入れる文言
  "--ui-toast-offset-bottom", // 利用側が入れる位置
  "--ui-description-list-term-width", // 利用側が入れる幅
  // Zag.js が positioner に入れる値
  "--available-height",
  "--available-width",
  "--reference-width",
]);

const COLOR_FUNCTIONS = /^(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|light-dark|device-cmyk)$/i;
// CSS の色の名前。transparent、currentColor、システムの色は許可する
const COLOR_NAMES = new Set(
  `aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood
  cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray
  darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
  darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue
  firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew
  hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan
  lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray
  lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue
  mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred
  midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid
  palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple
  rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue
  slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white
  whitesmoke yellow yellowgreen`.split(/\s+/),
);
const SYSTEM_COLORS =
  /^(Canvas|CanvasText|LinkText|VisitedText|ActiveText|ButtonFace|ButtonText|ButtonBorder|Field|FieldText|Highlight|HighlightText|SelectedItem|SelectedItemText|Mark|MarkText|GrayText|AccentColor|AccentColorText)$/i;
const DESIGN_KEYWORDS =
  /^(thin|medium|thick|bold|bolder|lighter|(xx?-|xxx-)?(small|large)|smaller|larger|ease|ease-in|ease-out|ease-in-out|step-start|step-end)$/i;
const DESIGN_FUNCTIONS = /^(cubic-bezier|steps|linear|scale[xyz3d]*|blur|drop-shadow)$/i;
// 単位のない数値もデザインの値になるプロパティ
const NUMBER_PROPS = /^(font-weight|line-height|opacity|font|scale)$/i;

const cssFiles = (dir) =>
  readdirSync(dir, { recursive: true })
    .filter((name) => name.endsWith(".css"))
    .map((name) => `${dir}/${name}`)
    .sort();

const errors = [];
const report = (file, node, message) =>
  errors.push(`${file}:${node.source?.start?.line ?? 1}  ${message}`);

const parse = (file) => postcss.parse(readFileSync(file, "utf8"), { from: file });
const declared = (file) => {
  const names = new Set();
  parse(file).walkDecls(/^--ui-/, (decl) => names.add(decl.prop));
  return names;
};

const required = declared(TEMPLATE);
const optional = declared(DEFAULTS);
const tokens = new Set([...required, ...optional]);
/** 部品の CSS の :root, [data-theme] で定義した、その部品の値 */
const componentValues = new Map();
const DEFINITION = ":root,\n  [data-theme]";
const isDefinition = (decl) => decl.prop.startsWith("--ui-") && decl.parent.selector === DEFINITION;
for (const file of cssFiles(`${STYLES}/components`))
  parse(file).walkDecls(/^--ui-/, (decl) => {
    if (!isDefinition(decl)) return;
    if (tokens.has(decl.prop) || componentValues.has(decl.prop))
      report(file, decl, `${decl.prop} は、ほかの場所でも定義されています`);
    componentValues.set(decl.prop, decl.value);
  });
const known = new Set([...tokens, ...componentValues.keys(), ...UTILITY_VARS]);

const ancestors = (node) => {
  const list = [];
  for (let parent = node.parent; parent; parent = parent.parent) list.push(parent);
  return list;
};
const inMedia = (node, query) =>
  ancestors(node).some((p) => p.name === "media" && p.params.includes(query));

/* 種類の名前。書き間違えても標準の見た目で表示され、画面では気づきにくい */
const checkEmphasis = (file, node, component, value) => {
  const names = emphases[component];
  if (names && !names.includes(value))
    report(
      file,
      node,
      `${component} の種類に ${value} はありません（使える名前: ${names.join("、")}）`,
    );
};
const EMPHASIS_VAR = /^--_([a-z-]+)-emphasis$/;
const checkEmphasisDecl = (file, decl) => {
  const component = decl.prop.match(EMPHASIS_VAR)?.[1];
  if (!component || decl.value.startsWith("var(")) return;
  checkEmphasis(file, decl, component, decl.value.trim());
};

/* ---- 部品の CSS ---- */
const componentFiles = cssFiles(`${STYLES}/components`);
const privateDeclared = new Set();
for (const file of componentFiles)
  parse(file).walkDecls(/^--_/, (decl) => privateDeclared.add(decl.prop));

function checkValue(file, decl) {
  const allowed = decl.prev();
  if (allowed?.type === "comment" && allowed.text.startsWith("check-css: allow")) return;
  const bad = (text) =>
    report(file, decl, `${decl.prop}: ${text}  ← 変数（--ui-*）を参照してください`);

  valueParser(decl.value).walk((node) => {
    if (node.type === "function") {
      const name = node.value.toLowerCase();
      if (name === "url") return false;
      if (name === "var") {
        const variable = node.nodes[0].value;
        if (variable.startsWith("--_")) {
          if (!privateDeclared.has(variable))
            report(file, decl, `${variable} が宣言されていません`);
        } else if (!known.has(variable))
          report(file, decl, `${variable} は、共通の変数にも部品の CSS にもありません`);
        return;
      }
      if (COLOR_FUNCTIONS.test(name) || DESIGN_FUNCTIONS.test(name)) bad(`${node.value}()`);
      return;
    }
    if (node.type !== "word") return;
    const word = node.value;
    if (/^#[0-9a-f]{3,8}$/i.test(word) || COLOR_NAMES.has(word.toLowerCase())) return bad(word);
    if (SYSTEM_COLORS.test(word)) {
      if (!inMedia(decl, "forced-colors"))
        report(
          file,
          decl,
          `${decl.prop}: ${word}  ← システムの色は forced-colors の中だけで使えます`,
        );
      return;
    }
    if (DESIGN_KEYWORDS.test(word)) return bad(word);
    const number = valueParser.unit(word);
    if (!number) return;
    if (Number(number.number) === 0) return;
    if (["100%", "1em"].includes(word) || /^(deg|turn|fr)$/i.test(number.unit)) return;
    if (number.unit) return bad(word);
    if (NUMBER_PROPS.test(decl.prop) && !(decl.prop === "opacity" && word === "1")) bad(word);
  });
}

for (const file of componentFiles) {
  const root = parse(file);
  for (const node of root.nodes) {
    if (node.type === "comment") continue;
    if (
      node.type !== "atrule" ||
      node.name !== "layer" ||
      !/^ui\.(base|shared|components)$/.test(node.params) ||
      !node.nodes
    )
      report(
        file,
        node,
        "CSS は @layer ui.base / ui.shared / ui.components のどれかの中に書いてください",
      );
  }
  root.walkAtRules("layer", (rule) => {
    if (!rule.nodes) report(file, rule, `レイヤーの順番は ${ORDER_FILE} だけで宣言してください`);
  });
  root.walkAtRules("container", (rule) => {
    for (const [, name, value] of rule.params.matchAll(
      /style\(\s*(--[\w-]+)\s*:\s*([^)]+?)\s*\)/g,
    )) {
      if (!known.has(name) && !privateDeclared.has(name))
        report(file, rule, `${name} が宣言されていません`);
      const component = name.match(EMPHASIS_VAR)?.[1];
      if (component) checkEmphasis(file, rule, component, value);
    }
  });
  root.walkRules((rule) => {
    if (rule.selector === DEFINITION) return;
    const scope = rule.selector.match(/data-scope="([\w-]+)"/)?.[1];
    for (const [, value] of rule.selector.matchAll(/\[data-emphasis="([\w-]+)"\]/g))
      checkEmphasis(file, rule, scope, value);
    if (/:hover\b/.test(rule.selector) && !inMedia(rule, "hover: hover"))
      report(file, rule, ":hover は @media (hover: hover) の中に書いてください");
    // 状態や種類の条件を :where() の外に書くと、利用側の CSS で上書きしにくくなる
    const outside = valueParser(rule.selector)
      .nodes.map((n) => (n.type === "function" ? "" : valueParser.stringify(n)))
      .join("");
    const state = outside.match(
      /\[(?!data-scope|data-part)[^\]]+\]|(?<!:):(hover|active|focus-visible|focus|checked|indeterminate|disabled)\b/,
    );
    if (state)
      report(file, rule, `${state[0]}  ← 状態や種類の条件は :where() の中に書いてください`);
  });
  root.walkDecls((decl) => {
    if (!isDefinition(decl)) checkValue(file, decl);
    checkEmphasisDecl(file, decl);
  });
}

parse(PAGE_CSS).walkDecls((decl) => checkValue(PAGE_CSS, decl));

/* ---- デザインの CSS ---- */
const designFiles = [
  TEMPLATE,
  ...cssFiles("designs").filter((file) => file.endsWith("/design.css")),
];
const designSelectors = new Set([
  ":root",
  "[data-theme]",
  '[data-theme="dark"]',
  '[data-theme="light"]',
]);
for (const file of designFiles) {
  const root = parse(file);
  root.walkAtRules((rule) => report(file, rule, `@${rule.name} は書けません`));
  root.walkRules((rule) => {
    for (const selector of rule.selectors)
      if (!designSelectors.has(selector)) report(file, rule, `セレクタ ${selector} は書けません`);
  });
  const names = new Set();
  root.walkDecls((decl) => {
    names.add(decl.prop);
    if (decl.prop === "color-scheme") return;
    if (!decl.prop.startsWith("--"))
      report(file, decl, `${decl.prop} は書けません。変数だけを書いてください`);
    else if (componentValues.has(decl.prop))
      report(file, decl, `${decl.prop} は部品の値です。デザインの button.css などに書いてください`);
    else if (decl.prop.startsWith("--ui-") && !tokens.has(decl.prop))
      report(file, decl, `${decl.prop} は defaults.css にも design.template.css にもありません`);
  });
  for (const name of required)
    if (!names.has(name)) errors.push(`${file}  必須の ${name} がありません`);
}

/* ---- デザインの、部品ごとの CSS ---- */
for (const file of cssFiles("designs").filter((name) => /\/\w[\w-]*\/(?!design\.css$)/.test(name)))
  parse(file).walkDecls((decl) => {
    if (tokens.has(decl.prop))
      report(file, decl, `${decl.prop} は共通の変数です。design.css に書いてください`);
    for (const [, name] of `${decl.prop}: ${decl.value}`.matchAll(/(--ui-[\w-]+)/g))
      if (!known.has(name))
        report(file, decl, `${name} は、共通の変数にも部品の CSS にもありません`);
  });

/* ---- アイコン・塗りの上の文字と、背景のコントラスト比 ----
   組み合わせは部品の CSS から読む。デザインごとの light と dark で、3 以上あることを確かめる */
const MIN_CONTRAST = 3;
const SURFACE = "var(--ui-color-surface)";
const PAGE = "var(--ui-color-bg)";
// 部品の変数 → 背景。文字列は同じルールの中の変数、配列は面の色
const contrastPairs = {
  "--_alert-tone-icon": [SURFACE],
  "--_alert-tone-fg": "--_alert-tone-bg",
  "--_toast-icon": [SURFACE],
  "--_timeline-fg": "--_timeline-bg",
  "--_timeline-border": [PAGE, SURFACE],
  // 塗りと、その上の文字
  "--_button-solid-fg": "--_button-solid-bg",
  "--_badge-solid-fg": "--_badge-solid-bg",
};
// 未着手の丸。Checkbox の枠と同じ色で、変えるなら一緒に変える
const CONTRAST_EXCEPTIONS = new Set(["--_timeline-border: var(--ui-color-border-strong)"]);

const defaultValues = new Map(componentValues);
parse(DEFAULTS).walkDecls(/^--ui-/, (decl) => defaultValues.set(decl.prop, decl.value));
const themes = designFiles.flatMap((file) => {
  const light = new Map(defaultValues);
  const dark = new Map();
  parse(file).walkDecls(/^--ui-/, (decl) =>
    (decl.parent.selector.includes("dark") ? dark : light).set(decl.prop, decl.value),
  );
  return [
    { name: `${file} の light`, values: light },
    { name: `${file} の dark`, values: new Map([...light, ...dark]) },
  ];
});
const checkedPairs = new Set();
for (const file of componentFiles)
  parse(file).walkDecls((decl) => {
    const target = contrastPairs[decl.prop];
    if (!target || CONTRAST_EXCEPTIONS.has(`${decl.prop}: ${decl.value}`)) return;
    checkedPairs.add(decl.prop);
    const sibling = decl.parent.nodes.find((node) => node.prop === target)?.value;
    const backgrounds =
      typeof target !== "string" ? target : sibling === "transparent" ? [PAGE, SURFACE] : [sibling];
    for (const { name, values } of themes)
      for (const background of backgrounds) {
        const colors = [decl.value, background].map(
          (value) => value && resolveColor(value, values),
        );
        const pair = `${name}  ${decl.value} と背景 ${background}`;
        if (colors.includes(undefined)) report(file, decl, `${pair} の色を読めません`);
        else if (contrast(...colors) < MIN_CONTRAST)
          report(
            file,
            decl,
            `${pair} のコントラスト比が ${contrast(...colors).toFixed(2)} です（${MIN_CONTRAST} 以上にしてください）`,
          );
      }
  });
for (const name of Object.keys(contrastPairs))
  if (!checkedPairs.has(name))
    errors.push(`scripts/check-css.mjs  ${name} が部品の CSS にありません`);

/* ---- Tailwind のクラス ---- */
const bridged = new Set();
parse(TAILWIND).walkDecls((decl) => {
  const name = decl.value.match(/^var\((--ui-[\w-]+)\)$/)?.[1];
  if (!tokens.has(name)) report(TAILWIND, decl, `${decl.value} は基盤の項目ではありません`);
  bridged.add(name);
});
for (const name of [...required, ...optional])
  if (name.startsWith("--ui-color-") && !bridged.has(name))
    errors.push(`${TAILWIND}  ${name} がありません`);

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} 件の問題があります。`);
  process.exit(1);
}
console.log(
  `問題はありません（部品の CSS ${componentFiles.length} 件、デザイン ${designFiles.length} 件。必須 ${required.size} 項目、省略可 ${optional.size} 項目、部品の値 ${componentValues.size} 項目）`,
);
