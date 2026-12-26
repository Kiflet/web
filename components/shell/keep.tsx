"use client";

import { useState, type ReactNode } from "react";

// Shows what it was first given, for as long as the page is open (see
// `answering` in lib/leave.ts).
export function Keep({ children }: { children?: ReactNode }) {
  const [first] = useState(children);
  return first;
}
