import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  Gauge,
  IndianRupee,
  MapPin,
  Moon,
  ShieldCheck,
  Sun,
  Wrench,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { BrandLogo } from "../components/common/BrandLogo";
import { Button } from "../components/ui/Button";
import { VehicleShowcase3D } from "../components/three/VehicleShowcase3D";

const CAPABILITIES = [
  {
    icon: Gauge,
    title: "Dual Date & Mileage Triggers",
    description:
      "Automatically surface vehicles reaching either their configured calendar interval or odometer threshold since last completion.",
    tag: "AUTO-SCHEDULE",
  },
  {
    icon: Wrench,
    title: "Enforced 4-Stage Lifecycle",
    description:
      "Move service jobs cleanly from Due to Booked, In Service, and Completed with server-validated transitions and audit notes.",
    tag: "WORKFLOW",
  },
  {
    icon: BellRing,
    title: "Cycle-Scoped Overdue Alerts",
    description:
      "Track vehicles past their booking grace period, dismiss acknowledged alerts for the current cycle, and alert again on the next.",
    tag: "COMPLIANCE",
  },
  {
    icon: IndianRupee,
    title: "Cost, Fuel & Parts Analytics",
    description:
      "Combine fuel efficiency, OEM spare-part inventory deductions, and bay labor into monthly INR cost-per-kilometre reports.",
    tag: "ECONOMICS",
  },
  {
    icon: MapPin,
    title: "Driver & Corridor GPS Tracking",
    description:
      "Assign licensed commercial drivers, log inter-city trips, and monitor live hub coordinates across Mumbai, Pune, Bengaluru, and Delhi.",
    tag: "TELEMATICS",
  },
  {
    icon: FileSpreadsheet,
    title: "Renewals, Warranties & CSV Ops",
    description:
      "Stay ahead of Insurance, RC, and PUC renewals alongside OEM warranty claims, recall campaigns, and bulk odometer CSV imports.",
    tag: "GOVERNANCE",
  },
];

const METRICS_STRIP = [
  {
    label: "Preventive Trigger Engine",
    value: "Date + km",
    detail: "First-reached interval calculation",
  },
  {
    label: "Maintenance Bay Flow",
    value: "4 Stages",
    detail: "Due, Booked, In Service, Completed",
  },
  {
    label: "Compliance & Renewals",
    value: "RC · Ins · PUC",
    detail: "Automated expiry watchlists",
  },
  {
    label: "Technician Access Control",
    value: "Manager Verified",
    detail: "Role-gated approval workflow",
  },
];

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const workspacePath = user?.role === "TECHNICIAN" ? "/my-services" : "/dashboard";

  return (
    <div className="min-h-screen bg-[#f7f7f5] text-zinc-900 transition-colors duration-150 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#f7f7f5]/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/90">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo size="md" />
            <div>
              <span className="block text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                FleetOps
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-wider text-zinc-500 sm:block dark:text-zinc-400">
                Maintenance Operations
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Light mode" : "Dark mode"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-stone-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <Link to={workspacePath}>
                <Button size="sm">
                  Open Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm">
                    Technician Signup
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="mx-auto max-w-[1440px] px-4 pb-12 pt-10 sm:px-8 lg:px-12 lg:pb-16 lg:pt-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="space-y-6 lg:col-span-5 xl:col-span-5"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                <span className="h-1.5 w-1.5 rounded-full bg-[#13342e] dark:bg-zinc-100" />
                Indian Commercial Fleet Operations
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-5xl sm:leading-[1.08] dark:text-zinc-50">
                Keep every commercial vehicle compliant and road-ready.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
                A unified maintenance command center for fleet managers and verified shop technicians
                to manage preventive service intervals, drivers, fuel costs, renewals, recalls, and
                real-time corridor tracking.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {isAuthenticated ? (
                  <Link to={workspacePath}>
                    <Button size="lg">
                      Go to Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/login">
                      <Button size="lg">
                        Sign in to Workspace
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link to="/signup">
                      <Button variant="outline" size="lg">
                        Technician Signup
                      </Button>
                    </Link>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 border-t border-stone-200/90 pt-5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0f3d2e] dark:text-emerald-400" />
                  Single centrally-managed Fleet Manager
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#0f3d2e] dark:text-emerald-400" />
                  Append-only service audit timeline
                </span>
              </div>
            </motion.div>

            {/* Frameless 3D Vehicle Animation spanning right columns cleanly */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.1, ease: "easeOut" }}
              className="lg:col-span-7 xl:col-span-7"
            >
              <VehicleShowcase3D
                className="h-[320px] w-full sm:h-[420px] lg:h-[470px]"
                ariaLabel="Interactive 3D commercial fleet vehicle animation"
              />
            </motion.div>
          </div>

          {/* Full-width Fleet Ops Highlight Strip */}
          <div className="mt-10 grid grid-cols-1 gap-3 border-t border-stone-200/80 pt-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-zinc-800">
            {METRICS_STRIP.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-stone-200/90 bg-white/80 px-5 py-4 dark:border-zinc-800 dark:bg-zinc-900/60"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {item.label}
                </p>
                <p className="mt-1.5 font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {item.value}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="border-t border-stone-200/80 bg-white py-16 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35 }}
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            >
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Built for shop-floor precision
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
                  Everything needed from interval alert to completed sign-off.
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                Engineered for Indian commercial fleets running Tata, Mahindra, Maruti Suzuki,
                Hyundai, Toyota, and Kia vehicles across regional hubs.
              </p>
            </motion.div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((cap, index) => {
                const Icon = cap.icon;
                return (
                  <motion.div
                    key={cap.title}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="rounded-xl border border-stone-200 bg-[#f7f7f5]/60 p-6 transition-colors hover:border-stone-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-zinc-700"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#13342e] text-white dark:bg-zinc-100 dark:text-zinc-950">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        {cap.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {cap.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {cap.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-stone-200/80 py-14 dark:border-zinc-800">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col justify-between gap-6 rounded-2xl border border-stone-200 bg-white p-7 sm:flex-row sm:items-center sm:p-9 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#13342e] dark:text-zinc-200">
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>Ready for dispatch &amp; technician workflows</span>
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50">
                  Start managing your fleet operations today.
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Sign in with one of the demo credentials or submit a technician onboarding request
                  for manager approval.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link to={isAuthenticated ? workspacePath : "/login"}>
                  <Button size="lg">
                    <CheckCircle2 className="h-4 w-4" />
                    {isAuthenticated ? "Enter App" : "Sign in"}
                  </Button>
                </Link>
                {!isAuthenticated && (
                  <Link to="/signup">
                    <Button variant="outline" size="lg">
                      Technician Signup
                    </Button>
                  </Link>
                )}
              </div>
            </motion.div>
          </div>
        </section>
      </main>
    </div>
  );
}
