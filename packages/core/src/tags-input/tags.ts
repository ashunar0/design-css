// TagsInput の文字の分割と、タグの追加

const SEPARATOR = /[\n\r\t,，、]/;

/** 分割する文字を含むか */
export const hasSeparator = (text: string) => SEPARATOR.test(text);

export type AddedTags = {
  values: string[];
  added: string[];
  /** すでにあったもの */
  duplicated: string[];
  /** 上限を超えて、追加できなかったもの */
  rest: string[];
};

/** 改行・タブ・カンマ・読点で分け、前後の空白を除いて追加する。同じものは 2 つ入れない */
export function addTags(current: readonly string[], text: string, max = Infinity): AddedTags {
  const result: AddedTags = { values: [...current], added: [], duplicated: [], rest: [] };
  for (const part of text.split(SEPARATOR)) {
    const tag = part.trim();
    if (!tag) continue;
    if (result.values.includes(tag)) result.duplicated.push(tag);
    else if (result.values.length >= max) result.rest.push(tag);
    else {
      result.values.push(tag);
      result.added.push(tag);
    }
  }
  return result;
}

const quote = (tags: string[]) => tags.map((tag) => `「${tag}」`).join("");

/** 追加の結果を、読み上げる文にする */
export const describeAdded = ({ added, duplicated }: AddedTags) =>
  [
    added.length > 0 && `${quote(added)}を追加しました。`,
    duplicated.length > 0 && `${quote(duplicated)}は追加済みです。`,
  ]
    .filter(Boolean)
    .join("");
