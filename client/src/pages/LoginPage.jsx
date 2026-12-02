import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { extractErrorMessage } from "../services/api";
import { Button } from "../components/ui/Button";
import { Card, CardContent } from "../components/ui/Card";
import { InputField } from "../components/ui/FormField";
import { BrandLogo } from "../components/common/BrandLogo";
import { FleetTelemetry3D } from "../components/three/FleetTelemetry3D";

const DEMO_ACCOUNTS = [
  {
    name: "Alex Rivera",
    email: "manager@fleet.local",
    password: "Manager123!",
    roleLabel: "Fleet Manager",
  },
  {
    name: "Samira Patel",
    email: "samira.tech@fleet.local",
    password: "Tech123!",
    roleLabel: "Technician",
  },
  {
    name: "Marcus Chen",
    email: "marcus.tech@fleet.local",
    password: "Tech123!",
    roleLabel: "Technician",
  },
];

export function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated && user) {
    const target = user.role === "TECHNICIAN" ? "/my-services" : "/dashboard";
    return <Navigate to={target} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const loggedInUser = await login(email, password);
      const from = location.state?.from?.pathname;
      const defaultRoute =
        loggedInUser.role === "TECHNICIAN" ? "/my-services" : "/dashboard";
      navigate(from && from !== "/login" ? from : defaultRoute, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to sign in"));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#f7f7f5] px-4 py-10 transition-colors duration-150 dark:bg-zinc-950">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Light mode" : "Dark mode"}
        className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-stone-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="w-full max-w-md">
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
              <FleetTelemetry3D
                className="h-12 w-20 shrink-0"
                ariaLabel="Animated 3D fleet delivery vehicle"
              />
            </div>

            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                Sign in to your account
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

              <InputField
                id="email"
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="name@fleet.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <InputField
                id="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <Button type="submit" className="w-full" loading={submitting}>
                Sign in
              </Button>
            </form>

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
                      <span className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        {acct.name}
                      </span>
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
