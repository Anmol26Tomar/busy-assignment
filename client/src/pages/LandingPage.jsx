import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FallingLeaves } from "falling-leaves/react";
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
    <div className="min-h-screen bg-[#FAF9F6] bg-[radial-gradient(ellipse_at_top_right,_rgba(222,205,245,0.28),transparent_50%)] text-[#241F21] transition-colors duration-200 dark:bg-[#151314] dark:bg-[radial-gradient(ellipse_at_top_right,_rgba(76,133,119,0.10),transparent_50%)] dark:text-[#F5F2EC]">
      {/* Sticky Subtle Glass Header */}
      <header className="glass-surface sticky top-0 z-30 border-b">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              <span className="block text-sm font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
                FleetOps
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-[#63595C] sm:block dark:text-[#B0A6A9]">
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#63595C] transition-colors hover:bg-[#4C8577]/10 hover:text-[#4C8577] dark:text-[#B0A6A9] dark:hover:bg-[#4C8577]/20 dark:hover:text-[#FAF9F6] cursor-pointer"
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
        <section className="mx-auto max-w-[1440px] px-4 pb-14 pt-10 sm:px-8 lg:px-12 lg:pb-20 lg:pt-18">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="space-y-6 lg:col-span-5"
            >

              <h1 className="text-3xl font-semibold tracking-[-0.025em] text-[#241F21] sm:text-5xl sm:leading-[1.08] dark:text-[#F5F2EC]">
                Keep every commercial vehicle{" "}
                <span className="font-editorial italic font-normal text-[#4C8577] dark:text-[#7BB8A9]">
                  compliant
                </span>{" "}
                and road-ready.
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-[#63595C] sm:text-base dark:text-[#B0A6A9]">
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

              <div className="flex flex-wrap items-center gap-5 border-t border-[#C6AE82]/35 pt-5 text-xs text-[#63595C] dark:border-[#C6AE82]/20 dark:text-[#B0A6A9]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#4C8577]" />
                  Single centrally-managed Fleet Manager
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#C6AE82]" />
                  Append-only service audit timeline
                </span>
              </div>
            </motion.div>

            {/* Frameless 3D Vehicle Animation with Falling Leaves */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.38, delay: 0.08, ease: "easeOut" }}
              className="relative overflow-hidden rounded-md lg:col-span-7"
            >
              <FallingLeaves
                count={24}
                size={[11, 20]}
                speed={[0.55, 1.3]}
                wind={[-0.75, 0.25]}
                sway={[0.35, 1.0]}
                rotationSpeed={[-1.4, 1.4]}
                opacity={isDark ? 0.58 : 0.76}
                shapes={["maple", "ginkgo", "oak", "birch"]}
                colors={
                  isDark
                    ? ["#C6AE82", "#D8C196", "#64A696", "#DECDF5"]
                    : ["#C6AE82", "#B3945E", "#4C8577", "#9C7949"]
                }
                zIndex={15}
              />
              <VehicleShowcase3D
                className="h-[320px] w-full sm:h-[420px] lg:h-[470px]"
                ariaLabel="Interactive 3D commercial fleet vehicle animation"
              />
            </motion.div>
          </div>

          {/* Full-width Operational Highlights Strip */}
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-[#63595C]/10 pt-8 sm:grid-cols-2 lg:grid-cols-4 dark:border-[#DECDF5]/10">
            {METRICS_STRIP.map((item) => (
              <div
                key={item.label}
                className="rounded-md border border-[#63595C]/12 bg-white/85 px-5 py-4 shadow-[0_1px_2px_rgba(99,89,92,0.03)] transition-colors hover:border-[#C6AE82]/60 dark:border-[#DECDF5]/10 dark:bg-[#1D1A1B]/90 dark:hover:border-[#C6AE82]/35"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#63595C] dark:text-[#B0A6A9]">
                  {item.label}
                </p>
                <p className="mt-1.5 font-mono text-lg font-semibold text-[#4C8577] dark:text-[#7EB9AA]">
                  {item.value}
                </p>
                <p className="mt-0.5 text-xs text-[#63595C]/85 dark:text-[#B0A6A9]/85">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Capabilities Grid on Warm Secondary Foundation */}
        <section className="border-t border-[#63595C]/10 bg-[#F3F0EA]/70 py-16 dark:border-[#DECDF5]/10 dark:bg-[#191617]/80">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            >
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4C8577] dark:text-[#84BBAE]">
                  Built for shop-floor precision
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#241F21] sm:text-3xl dark:text-[#F5F2EC]">
                  Everything needed from interval alert to completed sign-off.
                </h2>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-[#63595C] dark:text-[#B0A6A9]">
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
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.28, delay: index * 0.04 }}
                    className="rounded-md border border-[#63595C]/12 bg-white p-6 shadow-[0_1px_3px_rgba(99,89,92,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C6AE82]/65 dark:border-[#DECDF5]/10 dark:bg-[#1D1A1B] dark:hover:border-[#C6AE82]/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#C6AE82]/40 bg-[#C6AE82]/16 text-[#4C8577] dark:border-[#C6AE82]/25 dark:bg-[#4C8577]/18 dark:text-[#8CC4B6]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#63595C]/75 dark:text-[#C6AE82]/80">
                        {cap.tag}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-semibold tracking-[-0.01em] text-[#241F21] dark:text-[#F5F2EC]">
                      {cap.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#63595C] dark:text-[#B0A6A9]">
                      {cap.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA with Subtle Thistle Accent Wash */}
        <section className="border-t border-[#63595C]/10 py-14 dark:border-[#DECDF5]/10">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col justify-between gap-6 rounded-md border border-[#C6AE82]/40 bg-[linear-gradient(135deg,rgba(255,255,255,0.95),rgba(222,205,245,0.28))] p-7 shadow-[0_6px_24px_rgba(99,89,92,0.06)] sm:flex-row sm:items-center sm:p-9 dark:border-[#DECDF5]/15 dark:bg-[linear-gradient(135deg,rgba(29,26,27,0.96),rgba(76,133,119,0.14))]"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8577] dark:text-[#84BBAE]">
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>Ready for dispatch &amp; technician workflows</span>
                </div>
                <h2 className="text-xl font-semibold tracking-[-0.015em] text-[#241F21] sm:text-2xl dark:text-[#F5F2EC]">
                  Start managing your fleet operations today.
                </h2>
                <p className="text-sm text-[#63595C] dark:text-[#B0A6A9]">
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
