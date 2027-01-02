import type { ReactNode } from "react";

const svg = (paths: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {paths}
  </svg>
);

// どれも Lucide と同じ形
export const check = svg(<path d="M20 6 9 17l-5-5" />);
export const more = svg(
  <>
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
    <circle cx="5" cy="12" r="1" />
  </>,
);
export const search = svg(
  <>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </>,
);
export const menu = svg(<path d="M4 6h16M4 12h16M4 18h16" />);
export const close = svg(<path d="M18 6 6 18M6 6l12 12" />);
