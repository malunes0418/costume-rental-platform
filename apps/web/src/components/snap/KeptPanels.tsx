"use client";

import { useState, type ReactNode } from "react";

/** Shows one panel at a time. Panels opened before stay behind it, so nothing typed in them is lost. */
export function KeptPanels<T extends string>({ value, panels }: { value: T; panels: Record<T, ReactNode> }) {
  const [opened, setOpened] = useState<T[]>([value]);
  if (!opened.includes(value)) setOpened([...opened, value]);

  return opened.map((key) => (
    <div key={key} hidden={key !== value}>
      {panels[key]}
    </div>
  ));
}
