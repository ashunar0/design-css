import type { ReactNode } from "react";

export const Item = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="item">
    <h3>{title}</h3>
    {children}
  </div>
);
