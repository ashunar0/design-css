// 最前面に表示するもののうち、外側のクリックで閉じるものではないものに付ける印。
// Dialog は、中で popover が開いていると、背面のクリックでそれだけを閉じて Dialog を残す。
// この印があるもの（説明や通知のように、出ているだけのもの）は、開いていても数えない
// Popover も同じ。CSS で処理するので、同じ印を popover.css のセレクタにも書いている
export const passivePopover = { "data-top-layer": "passive" } as const;

/** 外側のクリックで閉じるはずの popover が、中で開いているか */
export const hasDismissiblePopover = (element: HTMLElement) =>
  element.querySelector(':popover-open:not([data-top-layer="passive"])') !== null;
