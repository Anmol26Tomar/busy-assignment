import { useState } from "react";
import { Upload, CheckCircle2, XCircle } from "lucide-react";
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
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {!report ? (
          <form id="csv-import-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-700"
              />
              <p className="mt-2 text-xs text-slate-500">
                Example format: <code>registrationNumber,odometer</code>
              </p>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Total Rows</p>
                <p className="text-lg font-bold text-slate-900 tabular-nums">
                  {report.summary.totalRows}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs text-emerald-700">Succeeded</p>
                <p className="text-lg font-bold text-emerald-800 tabular-nums">
                  {report.summary.succeeded}
                </p>
              </div>
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                <p className="text-xs text-rose-700">Rejected</p>
                <p className="text-lg font-bold text-rose-800 tabular-nums">
                  {report.summary.failed}
                </p>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Vehicle</th>
                    <th className="px-3 py-2">Reading</th>
                    <th className="px-3 py-2">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.results.map((r) => (
                    <tr key={`${r.row}-${r.identifier}`}>
                      <td className="px-3 py-2 font-medium tabular-nums">#{r.row}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {r.identifier || "—"}
                      </td>
                      <td className="px-3 py-2 tabular-nums">
                        {r.submittedReading ?? "—"}
                      </td>
                      <td className="px-3 py-2">
                        {r.status === "SUCCESS" ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Updated {r.previousOdometer.toLocaleString()} →{" "}
                            {r.newOdometer.toLocaleString()} mi
                            {r.autoFlaggedDue ? " (Flagged Due)" : ""}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700">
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
