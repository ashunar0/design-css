"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

/**
 * 中の入力欄が入っているフォームがリセットされたあとに、onReset を呼ぶ。
 * ブラウザが入力欄を戻し、使う側の onReset が終わったあとに呼ぶので、ここで値を変更できる。
 * リセットが取り消された場合は呼ばない
 */
export function useFormReset(
  /** フォームの部品（input か select）か、その親を返す */
  getElement: () => HTMLElement | null,
  onReset: () => void,
  {
    formAction = false,
  }: {
    /**
     * <form action> の送信が終わったときに、React が行うリセットでも呼ぶか。
     * 値を最初に戻す部品では呼ばない。送信に失敗したときに、入力した値が消えるため
     */
    formAction?: boolean;
  } = {},
) {
  // 送信が終わったときに、必ず描画し直す。描画し直さないと、次の「後片付けと登録の間」ができない。
  // 使う側が中身を memo で包んだときなど、フォームだけが描画し直されることがある
  useFormStatus();
  const latest = useRef(onReset);
  useLayoutEffect(() => {
    latest.current = onReset;
  });
  // React は、useLayoutEffect の後片付けと登録の間にリセットする。useLayoutEffect で登録し直すと届かず、
  // useEffect なら届く。フォームが変わることもあるので、どちらも描画のたびに登録し直す
  const useRegister = formAction ? useEffect : useLayoutEffect;
  // oxlint-disable-next-line react/refs -- useRegister は useEffect か useLayoutEffect。描画の中では読まない
  useRegister(() => {
    const element = getElement();
    const control = element?.matches("input, select")
      ? element
      : element?.querySelector("input, select");
    const form = (control as HTMLInputElement | HTMLSelectElement | null)?.form;
    if (!form) return;
    const handleReset = (event: Event) => {
      setTimeout(() => {
        if (!event.defaultPrevented) latest.current();
      });
    };
    // capture で、ほかの処理より先に受け取る。使う側の onReset などで値が変わると、
    // その場で描画し直され、呼ばれる前に登録が外れるため
    form.addEventListener("reset", handleReset, { capture: true });
    return () => form.removeEventListener("reset", handleReset, { capture: true });
  });
}
