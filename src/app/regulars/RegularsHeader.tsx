"use client";

import { useState } from "react";
import {
  downloadRegularsWorkbook,
  type RegularsExportInput,
} from "@/lib/regulars-export";

export default function RegularsHeader({ exportInput }: { exportInput: RegularsExportInput }) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  async function handleExport() {
    if (isExporting) return;
    setExportError(null);
    setIsExporting(true);
    try {
      await downloadRegularsWorkbook(exportInput);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : "Export failed");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Regulars (Current Semester)</h1>
        <p className="mt-1 text-sm text-black/60 dark:text-white/60">
          Group events from {exportInput.semesterName} and see who attended enough of them to count
          as a regular.
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          className="btn btn-ghost shrink-0 disabled:opacity-50"
          onClick={() => void handleExport()}
          disabled={isExporting}
          title={`Export students who attended at least ${exportInput.minimum} events in a container`}
        >
          {isExporting ? "Exporting…" : "Export"}
        </button>
        {exportError && <p className="text-xs text-red-600 dark:text-red-400">{exportError}</p>}
      </div>
    </div>
  );
}
