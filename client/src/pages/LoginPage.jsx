import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Truck } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { extractErrorMessage } from "../services/api";
import { Button } from "../components/ui/Button";
import { Card, CardContent } from "../components/ui/Card";
import { InputField } from "../components/ui/FormField";

export function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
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
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-blue-400 shadow-sm">
            <Truck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            FleetOps Maintenance
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to manage fleet schedules, odometers, and service records
          </p>
        </div>

        <Card>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <InputField
                id="email"
                label="Email Address"
                type="email"
                autoComplete="email"
                placeholder="you@fleet.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <InputField
                id="password"
                label="Password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <Button type="submit" className="w-full" loading={submitting}>
                Sign in
              </Button>
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Demo Accounts
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => fillDemo("manager@fleet.local", "Manager123!")}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100 cursor-pointer"
                >
                  <span className="block font-semibold text-slate-800">Fleet Manager</span>
                  <span className="text-slate-500">manager@fleet.local</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("samira.tech@fleet.local", "Tech123!")}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100 cursor-pointer"
                >
                  <span className="block font-semibold text-slate-800">Technician</span>
                  <span className="text-slate-500">samira.tech@fleet.local</span>
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
