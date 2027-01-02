const collator = /* @__PURE__ */ new Intl.Collator("ja", {
  usage: "search",
  sensitivity: "base",
});

/** 大文字と小文字、全角と半角、ひらがなとカタカナを区別せずに、text の中に query があるかを調べる */
export function containsText(text: string, query: string) {
  const all = text.normalize("NFC");
  const part = query.normalize("NFC");
  for (let start = 0; start + part.length <= all.length; start++)
    if (collator.compare(all.slice(start, start + part.length), part) === 0) return true;
  return false;
}
