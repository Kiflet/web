"use client";

import { Printer } from "lucide-react";

import { Button } from "./button";

export function Print() {
  return (
    <Button onClick={() => window.print()} title="Or choose “Save as PDF” as the printer">
      <Printer aria-hidden />
      Print or save as PDF
    </Button>
  );
}
