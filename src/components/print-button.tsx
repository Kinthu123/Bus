"use client";

import { PrinterIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()}>
      <PrinterIcon width={16} height={16} /> Print ticket
    </Button>
  );
}
