import { useState } from "react";
import { Upload, CheckCircle2, XCircle, FileDown } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { vehicleService } from "../../services/vehicleService";
import { extractErrorMessage } from "../../services/api";

export function OdometerImportModal({ isOpen, onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);

  function handleClose() {
    setFile(null);
    setError("");
    setReport(null);
    onClose();
  }

  function handleDownloadSample() {
    const sample = [
      "registrationNumber,odometer",
      "UP32 CD 7390,32000",
      "GJ01 JK 8819,113500",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-odometer-import.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError("Please select a CSV file to upload.");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const result = await vehicleService.importOdometerCsv(file);
      setReport(result);
      onImported?.();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to import CSV"));
    } finally {
      setUploading(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Bulk Odometer CSV Import"
      description="Upload a CSV with columns registrationNumber and odometer. Invalid rows are rejected without blocking valid updates."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={handleClose} disabled={uploading}>
            {report ? "Done" : "Cancel"}
          </Button>
          {!report && (
            <Button type="submit" form="csv-import-form" loading={uploading}>
              <Upload className="h-4 w-4" />
              Import Readings
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}

        {!report ? (
          <form id="csv-import-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-5 text-center dark:border-zinc-800 dark:bg-zinc-950/60">
              <input
                type="file"
                accept=".csv,text/csv"
                aria-label="Choose odometer CSV file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#13342e] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-[#0d2520] dark:text-zinc-300 dark:file:bg-zinc-100 dark:file:text-zinc-950 dark:hover:file:bg-zinc-200"
              />
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Required columns: <code>registrationNumber,odometer</code>
              </p>
              <div className="mt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleDownloadSample}
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Download Sample CSV
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Rows</p>
                <p className="font-mono text-lg font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {report.summary.totalRows}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/60">
                <p className="text-xs text-emerald-700 dark:text-emerald-300">Succeeded</p>
                <p className="font-mono text-lg font-bold text-emerald-800 tabular-nums dark:text-emerald-200">
                  {report.summary.succeeded}
                </p>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 dark:border-rose-900 dark:bg-rose-950/60">
                <p className="text-xs text-rose-700 dark:text-rose-300">Rejected</p>
                <p className="font-mono text-lg font-bold text-rose-800 tabular-nums dark:text-rose-200">
                  {report.summary.failed}
                </p>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-lg border border-stone-200 dark:border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-200 bg-stone-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Vehicle</th>
                    <th className="px-3 py-2">Reading</th>
                    <th className="px-3 py-2">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-zinc-800">
                  {report.results.map((r) => (
                    <tr key={`${r.row}-${r.identifier}`}>
                      <td className="px-3 py-2 font-mono font-medium tabular-nums dark:text-zinc-200">
                        #{r.row}
                      </td>
                      <td className="px-3 py-2 font-mono font-medium text-zinc-900 dark:text-zinc-100">
                        {r.identifier || "—"}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums dark:text-zinc-300">
                        {r.submittedReading ?? "—"}
                      </td>
                      <td className="px-3 py-2">
                        {r.status === "SUCCESS" ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Updated {r.previousOdometer.toLocaleString()} →{" "}
                            {r.newOdometer.toLocaleString()} mi
                            {r.autoFlaggedDue ? " (Flagged Due)" : ""}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
                            <XCircle className="h-3.5 w-3.5 shrink-0" />
                            {r.reason}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
