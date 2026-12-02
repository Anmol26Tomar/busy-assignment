import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { extractErrorMessage } from "../services/api";
import { Button } from "../components/ui/Button";
import { Card, CardContent } from "../components/ui/Card";
import { InputField, SelectField } from "../components/ui/FormField";
import { BrandLogo } from "../components/common/BrandLogo";
import { VehicleShowcase3D } from "../components/three/VehicleShowcase3D";

const DEMO_ACCOUNTS = [
  {
    name: "Rajesh Sharma",
    email: "rajesh.manager@fleetops.in",
    password: "Manager123!",
    roleLabel: "Fleet Manager",
    badge: "EMP-1001 · Mumbai",
  },
  {
    name: "Priya Nair",
    email: "priya.tech@fleetops.in",
    password: "Tech123!",
    roleLabel: "Technician",
    badge: "TECH-201 · Pune",
  },
  {
    name: "Arjun Deshmukh",
    email: "arjun.tech@fleetops.in",
    password: "Tech123!",
    roleLabel: "Technician",
    badge: "TECH-202 · Mumbai",
  },
  {
    name: "Karthik Subramanian",
    email: "karthik.tech@fleetops.in",
    password: "Tech123!",
    roleLabel: "Technician",
    badge: "TECH-203 · Bengaluru",
  },
  {
    name: "Ananya Verma",
    email: "ananya.tech@fleetops.in",
    password: "Tech123!",
    roleLabel: "Technician",
    badge: "TECH-204 · Lucknow",
  },
];

export function LoginPage({ initialMode = "login" }) {
  const { isAuthenticated, user, login, signup } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const resolvedParamMode = searchParams.get("mode") === "signup" ? "signup" : initialMode;
  const [mode, setMode] = useState(resolvedParamMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("FLEET_MANAGER");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMode(searchParams.get("mode") === "signup" ? "signup" : initialMode);
    setError("");
  }, [initialMode, searchParams]);

  if (isAuthenticated && user) {
    const target = user.role === "TECHNICIAN" ? "/my-services" : "/dashboard";
    return <Navigate to={target} replace />;
  }

  const isSignup = mode === "signup";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const authenticatedUser = isSignup
        ? await signup({ name: name.trim(), email, password, role })
        : await login(email, password);
      const from = location.state?.from?.pathname;
      const defaultRoute =
        authenticatedUser.role === "TECHNICIAN" ? "/my-services" : "/dashboard";
      navigate(from && from !== "/login" && from !== "/signup" ? from : defaultRoute, {
        replace: true,
      });
    } catch (err) {
      setError(
        extractErrorMessage(err, isSignup ? "Failed to create account" : "Failed to sign in")
      );
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail, demoPassword) {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#f7f7f5] px-4 py-10 transition-colors duration-150 dark:bg-zinc-950">
      <div className="absolute left-4 top-4">
        <Link
          to="/"
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-stone-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Home</span>
        </Link>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Light mode" : "Dark mode"}
        className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-stone-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="w-full max-w-md"
      >
        <Card className="p-1 sm:p-2">
          <CardContent className="space-y-5 p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandLogo size="lg" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    FleetOps
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Maintenance &amp; Service Operations
                  </p>
                </div>
              </div>
              <VehicleShowcase3D
                compact
                className="h-12 w-20 shrink-0"
                ariaLabel="Animated 3D fleet delivery vehicle"
              />
            </div>

            <div className="grid grid-cols-2 rounded-lg border border-stone-200 bg-stone-100/80 p-0.5 dark:border-zinc-800 dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  !isSignup
                    ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isSignup
                    ? "bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                Create account
              </button>
            </div>

            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {isSignup ? "Create your FleetOps account" : "Sign in to your account"}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                Track service intervals, bay assignments, and odometer logs in one place.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
                  {error}
                </div>
              )}

              {isSignup && (
                <InputField
                  id="name"
                  label="Full name"
                  type="text"
                  autoComplete="name"
                  placeholder="Aarav Mehta"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}

              <InputField
                id="email"
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="name@fleetops.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <InputField
                id="password"
                label="Password"
                type="password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder={isSignup ? "At least 8 characters" : "Enter password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={isSignup ? 8 : undefined}
                required
              />

              {isSignup && (
                <SelectField
                  id="role"
                  label="Workspace role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="FLEET_MANAGER">Fleet Manager</option>
                  <option value="TECHNICIAN">Technician</option>
                </SelectField>
              )}

              <Button type="submit" className="w-full" loading={submitting}>
                {isSignup ? "Create account & enter workspace" : "Sign in"}
              </Button>
            </form>

            {!isSignup && (
              <div className="border-t border-stone-200/80 pt-4 dark:border-zinc-800">
                <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Demo accounts (click to fill)
                </p>
                <div className="space-y-2">
                  {DEMO_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.email}
                      type="button"
                      onClick={() => fillDemo(acct.email, acct.password)}
                      className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-stone-50/70 px-3 py-2 text-left transition-colors hover:bg-stone-100 dark:border-zinc-800 dark:bg-zinc-950/70 dark:hover:bg-zinc-800/70 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                            {acct.name}
                          </span>
                          {acct.badge && (
                            <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500">
                              {acct.badge}
                            </span>
                          )}
                        </div>
                        <span className="block truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {acct.email}
                        </span>
                      </div>
                      <span className="ml-2 shrink-0 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                        {acct.roleLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
