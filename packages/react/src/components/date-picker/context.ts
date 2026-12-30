"use client";

import type { Api } from "@zag-js/date-picker";
import { createContext, useContext } from "react";

/** Zag.js のカレンダーの状態と操作を読む */
export const ApiContext = createContext<(() => Api) | null>(null);

export function useApi() {
  const api = useContext(ApiContext);
  if (!api) throw new Error("DatePicker.Root の中で使ってください");
  return api;
}
