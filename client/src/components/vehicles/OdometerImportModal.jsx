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
                className="block w-full text-xs text-[#63595C] file:mr-3 file:rounded-[4px] file:border-0 file:bg-[#4C8577] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-[#3B6A5E] dark:text-[#B0A6A9]"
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
              <div className="rounded-[4px] border border-[#63595C]/15 bg-[#FAF9F6] p-3 dark:border-[#DECDF5]/12 dark:bg-[#151314]">
                <p className="text-xs text-[#63595C] dark:text-[#B0A6A9]">Total Rows</p>
                <p className="font-mono text-lg font-semibold text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
                  {report.summary.totalRows}
                </p>
              </div>
              <div className="rounded-[4px] border border-[#4C8577]/25 bg-[#4C8577]/10 p-3 dark:border-[#4C8577]/35 dark:bg-[#4C8577]/15">
                <p className="text-xs text-[#3B6A5E] dark:text-[#A4CFC4]">Succeeded</p>
                <p className="font-mono text-lg font-semibold text-[#2D554B] tabular-nums dark:text-[#BCE0D6]">
                  {report.summary.succeeded}
                </p>
              </div>
              <div className="rounded-[4px] border border-[#9F3A3A]/25 bg-[#FDECEC] p-3 dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70">
                <p className="text-xs text-[#9F3A3A] dark:text-[#FCA5A5]">Rejected</p>
                <p className="font-mono text-lg font-semibold text-[#7F2D2D] tabular-nums dark:text-[#FCA5A5]">
                  {report.summary.failed}
                </p>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-[4px] border border-[#63595C]/15 dark:border-[#DECDF5]/12">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#63595C]/12 bg-[#F7F4EE] text-[#63595C] dark:border-[#DECDF5]/10 dark:bg-[#191617] dark:text-[#B0A6A9]">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Vehicle</th>
                    <th className="px-3 py-2">Reading</th>
                    <th className="px-3 py-2">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#63595C]/10 dark:divide-[#DECDF5]/8">
                  {report.results.map((r) => (
                    <tr key={`${r.row}-${r.identifier}`}>
                      <td className="px-3 py-2 font-mono font-medium tabular-nums dark:text-[#E8E2DA]">
                        #{r.row}
                      </td>
                      <td className="px-3 py-2 font-mono font-medium text-[#241F21] dark:text-[#F5F2EC]">
                        {r.identifier || "—"}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums dark:text-[#D1C8CA]">
                        {r.submittedReading ?? "—"}
                      </td>
                      <td className="px-3 py-2">
                        {r.status === "SUCCESS" ? (
                          <span className="inline-flex items-center gap-1 font-medium text-[#3B6A5E] dark:text-[#A4CFC4]">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Updated {r.previousOdometer.toLocaleString()} →{" "}
                            {r.newOdometer.toLocaleString()} mi
                            {r.autoFlaggedDue ? " (Flagged Due)" : ""}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#9F3A3A] dark:text-[#FCA5A5]">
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
