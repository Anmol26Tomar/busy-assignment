import { useCallback, useEffect, useState } from "react";
import { Package, Plus, Search } from "lucide-react";
import { operationsService } from "../services/operationsService";
import { extractErrorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useDebounce } from "../hooks/useDebounce";
import { formatInr } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardContent } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { InputField, SelectField } from "../components/ui/FormField";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState } from "../components/ui/EmptyState";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../components/ui/Table";

export function PartsInventoryPage() {
  const { isFleetManager } = useAuth();
  const [data, setData] = useState({
    parts: [],
    categories: [],
    summary: { totalParts: 0, lowStockCount: 0, totalInventoryValueInr: 0 },
  });
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 250);
  const [category, setCategory] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    sku: "",
    name: "",
    category: "Lubricants",
    stockQty: "10",
    reorderLevel: "5",
    unitCostInr: "",
    supplier: "",
  });

  const [restockTarget, setRestockTarget] = useState(null);
  const [restockQty, setRestockQty] = useState("10");
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const loadParts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await operationsService.listParts({
        search: debouncedSearch || undefined,
        category: category || undefined,
        lowStockOnly: lowStockOnly ? "true" : undefined,
      });
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load parts inventory"));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, lowStockOnly]);

  useEffect(() => {
    loadParts();
  }, [loadParts]);

  async function handleCreateSubmit(e) {
    e.preventDefault();
    setModalError("");
    setSubmitting(true);
    try {
      await operationsService.createPart({
        sku: createForm.sku.trim().toUpperCase(),
        name: createForm.name.trim(),
        category: createForm.category.trim(),
        stockQty: Number(createForm.stockQty),
        reorderLevel: Number(createForm.reorderLevel),
        unitCostInr: Number(createForm.unitCostInr),
        supplier: createForm.supplier.trim() || null,
      });
      setCreateOpen(false);
      await loadParts();
    } catch (err) {
      setModalError(extractErrorMessage(err, "Failed to add part"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRestockSubmit(e) {
    e.preventDefault();
    if (!restockTarget) return;
    setModalError("");
    setSubmitting(true);
    try {
      await operationsService.restockPart(restockTarget.id, {
        addQty: Number(restockQty),
      });
      setRestockTarget(null);
      await loadParts();
    } catch (err) {
      setModalError(extractErrorMessage(err, "Failed to restock part"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
            Parts Inventory
          </h1>
          <p className="mt-0.5 text-xs text-[#63595C] sm:text-sm dark:text-[#B0A6A9]">
            Spare parts &amp; consumables stock linked directly to service jobs with automatic deduction on issue.
          </p>
        </div>

        {isFleetManager && (
          <Button
            size="sm"
            onClick={() => {
              setModalError("");
              setCreateOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Spare Part
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Active SKUs
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
              {data.summary.totalParts}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Low Stock Alerts
            </p>
            <p
              className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                data.summary.lowStockCount > 0
                  ? "text-[#9F3A3A] dark:text-[#FCA5A5]"
                  : "text-[#241F21] dark:text-[#F5F2EC]"
              }`}
            >
              {data.summary.lowStockCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
              Total Stock Valuation
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#241F21] tabular-nums dark:text-[#F5F2EC]">
              {formatInr(data.summary.totalInventoryValueInr)}
            </p>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="rounded-lg border border-[#9F3A3A]/25 bg-[#FDECEC] px-4 py-3 text-sm text-[#9F3A3A] dark:border-[#9F3A3A]/40 dark:bg-[#3A1919]/70 dark:text-[#FCA5A5]">
          {error}
        </div>
      )}

      <Card>
        <div className="flex flex-col justify-between gap-3 border-b border-[#63595C]/12 p-4 sm:flex-row sm:items-center dark:border-[#DECDF5]/10">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#63595C]/60 dark:text-[#B0A6A9]/60" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search SKU, part name, or supplier..."
              aria-label="Search parts inventory"
              className="min-h-[38px] w-full rounded-[4px] border border-[#63595C]/22 bg-white py-1.5 pl-9 pr-3 text-sm text-[#241F21] placeholder:text-[#63595C]/55 focus:border-[#4C8577] focus:outline-none focus:ring-2 focus:ring-[#4C8577]/20 dark:border-[#DECDF5]/15 dark:bg-[#151314] dark:text-[#F5F2EC] dark:placeholder:text-[#B0A6A9]/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SelectField
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-44"
            >
              <option value="">All Categories</option>
              {data.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectField>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="h-4 w-4 rounded border-[#63595C]/30 accent-[#4C8577] dark:border-[#DECDF5]/25"
              />
              Low stock only
            </label>
          </div>
        </div>

        {loading ? (
          <div className="p-6">
            <LoadingState message="Loading parts inventory..." />
          </div>
        ) : data.parts.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No parts found"
            description="Adjust your search filter or add a new spare part SKU."
          />
        ) : (
          <>
            <div className="divide-y divide-[#63595C]/12 md:hidden dark:divide-[#DECDF5]/10">
              {data.parts.map((part) => (
                <div key={part.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#4C8577] dark:text-[#7BB5A7]">
                        {part.sku}
                      </span>
                      <p className="text-sm font-medium text-[#241F21] dark:text-[#F5F2EC]">
                        {part.name}
                      </p>
                      <p className="text-xs text-[#63595C] dark:text-[#B0A6A9]">
                        {part.category} · {part.supplier || "Standard Vendor"}
                      </p>
                    </div>
                    <Badge variant={part.isLowStock ? "rose" : "emerald"} dot>
                      {part.stockQty} left
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#63595C] dark:text-[#B0A6A9]">
                      {formatInr(part.unitCostInr)} / unit
                    </span>
                    {isFleetManager && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setModalError("");
                          setRestockQty("10");
                          setRestockTarget(part);
                        }}
                      >
                        Restock
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <Table className="hidden md:block">
              <TableHead>
                <tr>
                  <TableHeaderCell>SKU</TableHeaderCell>
                  <TableHeaderCell>Part &amp; Supplier</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell className="text-right">Unit Cost</TableHeaderCell>
                  <TableHeaderCell>Stock Level</TableHeaderCell>
                  <TableHeaderCell className="text-right">Jobs Used</TableHeaderCell>
                  {isFleetManager && <TableHeaderCell className="text-right">Actions</TableHeaderCell>}
                </tr>
              </TableHead>
              <TableBody>
                {data.parts.map((part) => (
                  <TableRow key={part.id}>
                    <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-[#4C8577] dark:text-[#7BB5A7]">
                      {part.sku}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium text-[#241F21] dark:text-[#F5F2EC]">
                        {part.name}
                      </div>
                      {part.supplier && (
                        <div className="text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
                          {part.supplier}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-[#63595C] dark:text-[#B0A6A9]">
                      {part.category}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono text-xs font-medium tabular-nums text-[#241F21] dark:text-[#F5F2EC]">
                      {formatInr(part.unitCostInr)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant={part.isLowStock ? "rose" : "emerald"} dot className="font-mono">
                        {part.stockQty} in stock
                        {part.isLowStock ? ` (min ${part.reorderLevel})` : ""}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                      {part._count?.usages || 0}
                    </TableCell>
                    {isFleetManager && (
                      <TableCell className="whitespace-nowrap text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setModalError("");
                            setRestockQty("10");
                            setRestockTarget(part);
                          }}
                        >
                          Restock
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </Card>

      {/* Create Part Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Spare Part SKU"
        description="Register a spare part or consumable item that technicians can issue onto service records."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="create-part-form" loading={submitting}>
              Save Part
            </Button>
          </>
        }
      >
        <form id="create-part-form" onSubmit={handleCreateSubmit} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
              {modalError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField
              id="part-sku"
              label="SKU Code"
              placeholder="PRT-BRK-09"
              value={createForm.sku}
              onChange={(e) => setCreateForm((p) => ({ ...p, sku: e.target.value }))}
              required
            />
            <InputField
              id="part-cat"
              label="Category"
              placeholder="Brakes"
              value={createForm.category}
              onChange={(e) => setCreateForm((p) => ({ ...p, category: e.target.value }))}
              required
            />
          </div>
          <InputField
            id="part-name"
            label="Part Name"
            placeholder="Rear Brake Shoe Kit (Tata Ace)"
            value={createForm.name}
            onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <InputField
              id="part-qty"
              label="Opening Stock"
              type="number"
              min={0}
              value={createForm.stockQty}
              onChange={(e) => setCreateForm((p) => ({ ...p, stockQty: e.target.value }))}
              required
            />
            <InputField
              id="part-reorder"
              label="Reorder Level"
              type="number"
              min={0}
              value={createForm.reorderLevel}
              onChange={(e) => setCreateForm((p) => ({ ...p, reorderLevel: e.target.value }))}
              required
            />
            <InputField
              id="part-cost"
              label="Unit Cost (₹ INR)"
              type="number"
              step="0.01"
              min={0}
              value={createForm.unitCostInr}
              onChange={(e) => setCreateForm((p) => ({ ...p, unitCostInr: e.target.value }))}
              required
            />
          </div>
          <InputField
            id="part-supplier"
            label="Supplier (optional)"
            placeholder="Tata Genuine Parts Pune"
            value={createForm.supplier}
            onChange={(e) => setCreateForm((p) => ({ ...p, supplier: e.target.value }))}
          />
        </form>
      </Modal>

      {/* Restock Modal */}
      <Modal
        isOpen={Boolean(restockTarget)}
        onClose={() => setRestockTarget(null)}
        title={`Restock ${restockTarget?.sku || ""}`}
        description={restockTarget?.name}
        footer={
          <>
            <Button variant="outline" onClick={() => setRestockTarget(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="restock-part-form" loading={submitting}>
              Add Stock
            </Button>
          </>
        }
      >
        <form id="restock-part-form" onSubmit={handleRestockSubmit} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
              {modalError}
            </div>
          )}
          <InputField
            id="restock-qty"
            label="Quantity to Add"
            type="number"
            min={1}
            value={restockQty}
            onChange={(e) => setRestockQty(e.target.value)}
            hint={`Current stock: ${restockTarget?.stockQty ?? 0}`}
            required
          />
        </form>
      </Modal>
    </div>
  );
}
