/** aria-describedby などに入れる id を、空のものを除いて空白で区切る */
export const joinIds = (...ids: (string | false | null | undefined)[]) =>
  ids.filter(Boolean).join(" ") || undefined;
