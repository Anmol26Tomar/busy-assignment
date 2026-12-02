import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Fuel, Plus, Route, Search } from "lucide-react";
import { operationsService } from "../services/operationsService";
import { vehicleService } from "../services/vehicleService";
import { extractErrorMessage } from "../services/api";
import { useDebounce } from "../hooks/useDebounce";
import { formatDate, formatInr, formatMiles, toDateInputValue } from "../utils/formatters";
import { Button } from "../components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import {
  InputField,
  IndianPhoneField,
  SelectField,
  TextareaField,
  extractIndianTenDigits,
  formatIndianMobile,
} from "../components/ui/FormField";
import { DatePickerField } from "../components/ui/DatePickerField";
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

export function TripsFuelPage() {
  const [activeTab, setActiveTab] = useState("trips");
  const [vehicles, setVehicles] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 250);
  const [vehicleFilter, setVehicleFilter] = useState("");

  const [tripData, setTripData] = useState({
    trips: [],
    driverSummaries: [],
    summary: { totalTrips: 0, totalDistanceKm: 0, uniqueDrivers: 0 },
  });
  const [fuelData, setFuelData] = useState({
    fuelLogs: [],
    vehicleEfficiency: [],
    summary: { totalFills: 0, totalLitres: 0, totalCostInr: 0, avgKmPerLitre: null, avgCostPerKm: null },
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Trip form modal
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [tripForm, setTripForm] = useState({
    vehicleId: "",
    driverName: "",
    driverPhone: "",
    origin: "",
    destination: "",
    startOdometer: "",
    endOdometer: "",
    tripDate: toDateInputValue(new Date()),
    notes: "",
  });

  // Fuel form modal
  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [fuelForm, setFuelForm] = useState({
    vehicleId: "",
    fillDate: toDateInputValue(new Date()),
    odometer: "",
    litres: "",
    costInr: "",
    fuelType: "Diesel",
    stationName: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    vehicleService
      .list({ archived: "false", limit: 100 })
      .then((res) => setVehicles(res.vehicles || []))
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = {
        vehicleId: vehicleFilter || undefined,
        search: debouncedSearch || undefined,
        limit: 50,
      };
      if (activeTab === "trips") {
        const res = await operationsService.listTrips(params);
        setTripData(res);
      } else {
        const res = await operationsService.listFuelLogs(params);
        setFuelData(res);
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load fleet logs"));
    } finally {
      setLoading(false);
    }
  }, [activeTab, vehicleFilter, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openTripModal() {
    const first = vehicles[0];
    setModalError("");
    setTripForm({
      vehicleId: first?.id || "",
      driverName: "",
      driverPhone: "",
      origin: "",
      destination: "",
      startOdometer: first ? String(first.currentOdometer) : "",
      endOdometer: "",
      tripDate: toDateInputValue(new Date()),
      notes: "",
    });
    setTripModalOpen(true);
  }

  function openFuelModal() {
    const first = vehicles[0];
    setModalError("");
    setFuelForm({
      vehicleId: first?.id || "",
      fillDate: toDateInputValue(new Date()),
      odometer: first ? String(first.currentOdometer) : "",
      litres: "",
      costInr: "",
      fuelType: "Diesel",
      stationName: "",
    });
    setFuelModalOpen(true);
  }

  async function handleTripSubmit(e) {
    e.preventDefault();
    setModalError("");
    const phoneDigits = extractIndianTenDigits(tripForm.driverPhone);
    if (tripForm.driverPhone.trim() && phoneDigits.length !== 10) {
      setModalError("Driver contact must be exactly 10 digits (fixed +91 code).");
      return;
    }
    if (Number(tripForm.endOdometer) <= Number(tripForm.startOdometer)) {
      setModalError("End odometer must be greater than start odometer.");
      return;
    }
    setSubmitting(true);
    try {
      await operationsService.createTrip({
        vehicleId: tripForm.vehicleId,
        driverName: tripForm.driverName.trim(),
        driverPhone: phoneDigits ? formatIndianMobile(phoneDigits) : null,
        origin: tripForm.origin.trim(),
        destination: tripForm.destination.trim(),
        startOdometer: Number(tripForm.startOdometer),
        endOdometer: Number(tripForm.endOdometer),
        tripDate: tripForm.tripDate ? new Date(tripForm.tripDate).toISOString() : undefined,
        notes: tripForm.notes.trim() || null,
      });
      setTripModalOpen(false);
      await loadData();
    } catch (err) {
      setModalError(extractErrorMessage(err, "Failed to log trip"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFuelSubmit(e) {
    e.preventDefault();
    setModalError("");
    setSubmitting(true);
    try {
      await operationsService.createFuelLog({
        vehicleId: fuelForm.vehicleId,
        fillDate: fuelForm.fillDate ? new Date(fuelForm.fillDate).toISOString() : undefined,
        odometer: Number(fuelForm.odometer),
        litres: Number(fuelForm.litres),
        costInr: Number(fuelForm.costInr),
        fuelType: fuelForm.fuelType,
        stationName: fuelForm.stationName.trim() || null,
      });
      setFuelModalOpen(false);
      await loadData();
    } catch (err) {
      setModalError(extractErrorMessage(err, "Failed to log fuel entry"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Trips &amp; Fuel Efficiency
          </h1>
          <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm dark:text-zinc-400">
            Track driver trip mileage and fuel efficiency across the fleet; new odometer peaks sync due triggers automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "trips" ? (
            <Button size="sm" onClick={openTripModal} disabled={vehicles.length === 0}>
              <Plus className="h-3.5 w-3.5" />
              Log Driver Trip
            </Button>
          ) : (
            <Button size="sm" onClick={openFuelModal} disabled={vehicles.length === 0}>
              <Plus className="h-3.5 w-3.5" />
              Log Fuel Fill
            </Button>
          )}
        </div>
      </div>

      {/* Tab switcher */}
      <div className="inline-flex rounded-lg border border-stone-200 bg-stone-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900">
        <button
          type="button"
          onClick={() => setActiveTab("trips")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            activeTab === "trips"
              ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100"
              : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
          }`}
        >
          <Route className="h-3.5 w-3.5" />
          Driver Trip Logs
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("fuel")}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            activeTab === "fuel"
              ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100"
              : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
          }`}
        >
          <Fuel className="h-3.5 w-3.5" />
          Fuel &amp; Efficiency
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Summary KPIs */}
      {activeTab === "trips" ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Total Trips Logged
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {tripData.summary.totalTrips}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Total Distance Covered
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {formatMiles(tripData.summary.totalDistanceKm)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Active Drivers
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {tripData.summary.uniqueDrivers}
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Total Fuel Volume
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {fuelData.summary.totalLitres} L
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Total Fuel Spend
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {formatInr(fuelData.summary.totalCostInr)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Avg Efficiency
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {fuelData.summary.avgKmPerLitre ? `${fuelData.summary.avgKmPerLitre} km/L` : "—"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Avg Fuel Cost / km
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-zinc-900 tabular-nums dark:text-zinc-50">
                {fuelData.summary.avgCostPerKm ? formatInr(fuelData.summary.avgCostPerKm) : "—"}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Ledger Card */}
      <Card>
        <div className="flex flex-col justify-between gap-3 border-b border-stone-200/80 p-4 sm:flex-row sm:items-center dark:border-zinc-800">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={
                activeTab === "trips"
                  ? "Search driver, route, or reg..."
                  : "Search fuel station, type, or reg..."
              }
              aria-label="Search fleet logs"
              className="min-h-[38px] w-full rounded-lg border border-stone-300 bg-white py-1.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </div>

          <SelectField
            aria-label="Filter by vehicle"
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="w-full sm:w-60"
          >
            <option value="">All Vehicles</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.registrationNumber} — {v.make} {v.model}
              </option>
            ))}
          </SelectField>
        </div>

        {loading ? (
          <div className="p-6">
            <LoadingState message="Loading logs..." />
          </div>
        ) : activeTab === "trips" ? (
          tripData.trips.length === 0 ? (
            <EmptyState
              icon={Route}
              title="No trip logs found"
              description="Log driver trips to track route mileage and keep vehicle odometers updated."
            />
          ) : (
            <>
              <div className="divide-y divide-stone-200/70 md:hidden dark:divide-zinc-800">
                {tripData.trips.map((t) => (
                  <div key={t.id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {t.driverName}
                        </p>
                        <Link
                          to={`/vehicles/${t.vehicle?.id}`}
                          className="font-mono text-xs text-zinc-500 underline decoration-stone-300 dark:text-zinc-400"
                        >
                          {t.vehicle?.registrationNumber}
                        </Link>
                      </div>
                      <Badge variant="slate" className="font-mono">
                        +{formatMiles(t.distanceKm)}
                      </Badge>
                    </div>
                    <p className="text-xs text-zinc-700 dark:text-zinc-300">
                      {t.origin} → {t.destination}
                    </p>
                    <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatDate(t.tripDate)} · {t.startOdometer.toLocaleString("en-IN")} →{" "}
                      {t.endOdometer.toLocaleString("en-IN")} km
                    </p>
                  </div>
                ))}
              </div>

              <Table className="hidden md:block">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Date</TableHeaderCell>
                    <TableHeaderCell>Driver</TableHeaderCell>
                    <TableHeaderCell>Vehicle</TableHeaderCell>
                    <TableHeaderCell>Route</TableHeaderCell>
                    <TableHeaderCell>Odometer Span</TableHeaderCell>
                    <TableHeaderCell className="text-right">Distance</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {tripData.trips.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-zinc-600 dark:text-zinc-400">
                        {formatDate(t.tripDate)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {t.driverName}
                        </div>
                        {t.driverPhone && (
                          <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                            {t.driverPhone}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Link
                          to={`/vehicles/${t.vehicle?.id}`}
                          className="font-mono text-xs font-semibold text-zinc-900 underline decoration-stone-300 dark:text-zinc-100"
                        >
                          {t.vehicle?.registrationNumber}
                        </Link>
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {t.vehicle?.make} {t.vehicle?.model}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-zinc-800 dark:text-zinc-200">
                        <div>
                          {t.origin} → {t.destination}
                        </div>
                        {t.notes && (
                          <div className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
                            {t.notes}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
                        {t.startOdometer.toLocaleString("en-IN")} →{" "}
                        {t.endOdometer.toLocaleString("en-IN")} km
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-mono text-xs font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                        +{formatMiles(t.distanceKm)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )
        ) : fuelData.fuelLogs.length === 0 ? (
          <EmptyState
            icon={Fuel}
            title="No fuel entries found"
            description="Record fuel fill-ups to calculate km/L economy and running cost per km."
          />
        ) : (
          <>
            <div className="divide-y divide-stone-200/70 md:hidden dark:divide-zinc-800">
              {fuelData.fuelLogs.map((l) => (
                <div key={l.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/vehicles/${l.vehicle?.id}`}
                        className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100"
                      >
                        {l.vehicle?.registrationNumber}
                      </Link>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {l.stationName || l.fuelType}
                      </p>
                    </div>
                    <Badge variant="emerald" className="font-mono">
                      {l.kmPerLitre ? `${l.kmPerLitre} km/L` : "Baseline"}
                    </Badge>
                  </div>
                  <div className="flex justify-between font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    <span>
                      {l.litres} L · {formatInr(l.costInr)}
                    </span>
                    <span>{formatMiles(l.odometer)}</span>
                  </div>
                </div>
              ))}
            </div>

            <Table className="hidden md:block">
              <TableHead>
                <tr>
                  <TableHeaderCell>Fill Date</TableHeaderCell>
                  <TableHeaderCell>Vehicle</TableHeaderCell>
                  <TableHeaderCell>Fuel &amp; Station</TableHeaderCell>
                  <TableHeaderCell className="text-right">Odometer</TableHeaderCell>
                  <TableHeaderCell className="text-right">Litres</TableHeaderCell>
                  <TableHeaderCell className="text-right">Cost</TableHeaderCell>
                  <TableHeaderCell className="text-right">Efficiency</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {fuelData.fuelLogs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-zinc-600 dark:text-zinc-400">
                      {formatDate(l.fillDate)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Link
                        to={`/vehicles/${l.vehicle?.id}`}
                        className="font-mono text-xs font-semibold text-zinc-900 underline decoration-stone-300 dark:text-zinc-100"
                      >
                        {l.vehicle?.registrationNumber}
                      </Link>
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {l.vehicle?.make} {l.vehicle?.model}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-800 dark:text-zinc-200">
                      <span className="font-medium">{l.fuelType}</span>
                      {l.stationName && (
                        <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {l.stationName}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                      {formatMiles(l.odometer)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                      {l.litres} L
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono text-xs font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatInr(l.costInr)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-mono text-xs tabular-nums">
                      {l.kmPerLitre ? (
                        <div>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {l.kmPerLitre} km/L
                          </span>
                          <span className="block text-[10px] text-zinc-400">
                            {formatInr(l.costPerKm)}/km
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-400">Baseline</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </Card>

      {/* Driver mileage breakdown or Vehicle fuel efficiency breakdown */}
      {activeTab === "trips" && tripData.driverSummaries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Driver Mileage Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {tripData.driverSummaries.map((d) => (
                <div
                  key={d.driverName}
                  className="rounded-lg border border-stone-200/80 bg-stone-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/70"
                >
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {d.driverName}
                  </p>
                  <div className="mt-1 flex items-center justify-between font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    <span>{d.tripCount} trip(s)</span>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatMiles(d.totalDistanceKm)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "fuel" && fuelData.vehicleEfficiency.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Vehicle Fuel Efficiency Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {fuelData.vehicleEfficiency.map((ve) => (
                <div
                  key={ve.vehicleId}
                  className="rounded-lg border border-stone-200/80 bg-stone-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/70"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      {ve.registrationNumber}
                    </span>
                    <Badge variant="slate" className="font-mono">
                      {ve.avgKmPerLitre ? `${ve.avgKmPerLitre} km/L` : "1 fill"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {ve.make} {ve.model}
                  </p>
                  <div className="mt-2 flex justify-between font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                    <span>{ve.totalLitres} L</span>
                    <span>{formatInr(ve.totalCostInr)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Log Driver Trip Modal */}
      <Modal
        isOpen={tripModalOpen}
        onClose={() => setTripModalOpen(false)}
        title="Log Driver Trip"
        description="Record driver mileage and route details. Higher end odometer readings update the vehicle automatically."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setTripModalOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="log-trip-form" loading={submitting}>
              Save Trip Log
            </Button>
          </>
        }
      >
        <form id="log-trip-form" onSubmit={handleTripSubmit} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
              {modalError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              id="trip-vehicle"
              label="Vehicle"
              value={tripForm.vehicleId}
              onChange={(e) => {
                const v = vehicles.find((item) => item.id === e.target.value);
                setTripForm((p) => ({
                  ...p,
                  vehicleId: e.target.value,
                  startOdometer: v ? String(v.currentOdometer) : p.startOdometer,
                }));
              }}
              required
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} — {v.make} {v.model}
                </option>
              ))}
            </SelectField>
            <DatePickerField
              id="trip-date"
              label="Trip Date"
              value={tripForm.tripDate}
              onChange={(val) => setTripForm((p) => ({ ...p, tripDate: val }))}
              required
            />
            <InputField
              id="driver-name"
              label="Driver Name"
              placeholder="Vikram Rathore"
              value={tripForm.driverName}
              onChange={(e) => setTripForm((p) => ({ ...p, driverName: e.target.value }))}
              required
            />
            <IndianPhoneField
              id="driver-phone"
              label="Driver Contact"
              value={tripForm.driverPhone}
              onChange={(val) => setTripForm((p) => ({ ...p, driverPhone: val }))}
              hint="Optional"
            />
            <InputField
              id="trip-origin"
              label="Origin Hub"
              placeholder="Pune Chakan Hub"
              value={tripForm.origin}
              onChange={(e) => setTripForm((p) => ({ ...p, origin: e.target.value }))}
              required
            />
            <InputField
              id="trip-dest"
              label="Destination"
              placeholder="Mumbai JNPT Terminal"
              value={tripForm.destination}
              onChange={(e) => setTripForm((p) => ({ ...p, destination: e.target.value }))}
              required
            />
            <InputField
              id="trip-start-odo"
              label="Start Odometer (km)"
              type="number"
              min={0}
              value={tripForm.startOdometer}
              onChange={(e) => setTripForm((p) => ({ ...p, startOdometer: e.target.value }))}
              required
            />
            <InputField
              id="trip-end-odo"
              label="End Odometer (km)"
              type="number"
              min={0}
              value={tripForm.endOdometer}
              onChange={(e) => setTripForm((p) => ({ ...p, endOdometer: e.target.value }))}
              required
            />
          </div>
          <TextareaField
            id="trip-notes"
            label="Trip Notes (optional)"
            value={tripForm.notes}
            onChange={(e) => setTripForm((p) => ({ ...p, notes: e.target.value }))}
            rows={2}
          />
        </form>
      </Modal>

      {/* Log Fuel Fill Modal */}
      <Modal
        isOpen={fuelModalOpen}
        onClose={() => setFuelModalOpen(false)}
        title="Log Fuel Purchase"
        description="Track fuel fills to calculate km/L efficiency and INR/km running costs."
        footer={
          <>
            <Button variant="outline" onClick={() => setFuelModalOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" form="log-fuel-form" loading={submitting}>
              Save Fuel Entry
            </Button>
          </>
        }
      >
        <form id="log-fuel-form" onSubmit={handleFuelSubmit} className="space-y-4">
          {modalError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
              {modalError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              id="fuel-vehicle"
              label="Vehicle"
              value={fuelForm.vehicleId}
              onChange={(e) => {
                const v = vehicles.find((item) => item.id === e.target.value);
                setFuelForm((p) => ({
                  ...p,
                  vehicleId: e.target.value,
                  odometer: v ? String(v.currentOdometer) : p.odometer,
                }));
              }}
              required
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} — {v.make} {v.model}
                </option>
              ))}
            </SelectField>
            <DatePickerField
              id="fuel-date"
              label="Fill Date"
              value={fuelForm.fillDate}
              onChange={(val) => setFuelForm((p) => ({ ...p, fillDate: val }))}
              required
            />
            <InputField
              id="fuel-odo"
              label="Odometer at Fill (km)"
              type="number"
              min={0}
              value={fuelForm.odometer}
              onChange={(e) => setFuelForm((p) => ({ ...p, odometer: e.target.value }))}
              required
            />
            <SelectField
              id="fuel-type"
              label="Fuel Type"
              value={fuelForm.fuelType}
              onChange={(e) => setFuelForm((p) => ({ ...p, fuelType: e.target.value }))}
            >
              <option value="Diesel">Diesel</option>
              <option value="Petrol">Petrol</option>
              <option value="CNG">CNG</option>
              <option value="EV kWh">EV kWh</option>
            </SelectField>
            <InputField
              id="fuel-litres"
              label="Quantity (Litres / Units)"
              type="number"
              step="0.1"
              min="0.1"
              placeholder="35.5"
              value={fuelForm.litres}
              onChange={(e) => setFuelForm((p) => ({ ...p, litres: e.target.value }))}
              required
            />
            <InputField
              id="fuel-cost"
              label="Total Cost (₹ INR)"
              type="number"
              step="0.01"
              min="0"
              placeholder="3250"
              value={fuelForm.costInr}
              onChange={(e) => setFuelForm((p) => ({ ...p, costInr: e.target.value }))}
              required
            />
          </div>
          <InputField
            id="fuel-station"
            label="Fuel Station (optional)"
            placeholder="IndianOil Highway Plaza, Pune"
            value={fuelForm.stationName}
            onChange={(e) => setFuelForm((p) => ({ ...p, stationName: e.target.value }))}
          />
        </form>
      </Modal>
    </div>
  );
}
