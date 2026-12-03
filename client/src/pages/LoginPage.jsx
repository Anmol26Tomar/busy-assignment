import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Moon, ShieldCheck, Sun } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { extractErrorMessage } from "../services/api";
import { Button } from "../components/ui/Button";
import { Card, CardContent } from "../components/ui/Card";
import { InputField, IndianPhoneField, formatIndianMobile } from "../components/ui/FormField";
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
  const [phone, setPhone] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [experienceYears, setExperienceYears] = useState("3");
  const [hubLocation, setHubLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [pendingNotice, setPendingNotice] = useState(null);

  useEffect(() => {
    setMode(searchParams.get("mode") === "signup" ? "signup" : initialMode);
    setError("");
    setFieldErrors({});
  }, [initialMode, searchParams]);

  if (isAuthenticated && user) {
    const target = user.role === "TECHNICIAN" ? "/my-services" : "/dashboard";
    return <Navigate to={target} replace />;
  }

  const isSignup = mode === "signup";

  function validateSignupFields() {
    const errs = {};
    const trimmedName = name.trim();
    if (!/^[A-Za-z][A-Za-z\s.'-]{1,79}$/.test(trimmedName)) {
      errs.name = "Enter a valid full name (2–80 letters).";
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (!/^\d{10}$/.test(phoneDigits)) {
      errs.phone = "Enter exactly 10 digits (fixed +91 code).";
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      errs.email = "Enter a valid email address.";
    }

    if (specialty.trim().length < 2 || !/[A-Za-z]{2,}/.test(specialty.trim())) {
      errs.specialty = "Enter a descriptive trade specialty (e.g. BS6 Diesel).";
    }

    const exp = Number(experienceYears);
    if (experienceYears === "" || !Number.isInteger(exp) || exp < 0 || exp > 50) {
      errs.experienceYears = "Enter 0 to 50 years.";
    }

    if (hubLocation.trim().length < 2 || !/[A-Za-z]{2,}/.test(hubLocation.trim())) {
      errs.location = "Enter a valid city or hub name.";
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/.test(password)) {
      errs.password = "Use 8+ chars with uppercase, lowercase, and a number.";
    }

    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setPendingNotice(null);

    if (isSignup) {
      const validationErrors = validateSignupFields();
      if (Object.keys(validationErrors).length > 0) {
        setFieldErrors(validationErrors);
        setError("Please fix the highlighted registration fields.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        const result = await signup({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: formatIndianMobile(phone),
          specialty: specialty.trim(),
          experienceYears: Number(experienceYears) || 0,
          location: hubLocation.trim(),
        });
        setPendingNotice(
          result?.user || {
            name: name.trim(),
            email: email.trim(),
          }
        );
        setPassword("");
        setMode("login");
        return;
      }

      const authenticatedUser = await login(email, password);
      const from = location.state?.from?.pathname;
      const defaultRoute =
        authenticatedUser.role === "TECHNICIAN" ? "/my-services" : "/dashboard";
      navigate(from && from !== "/login" && from !== "/signup" ? from : defaultRoute, {
        replace: true,
      });
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          isSignup ? "Failed to submit technician registration" : "Failed to sign in"
        )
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
    setPendingNotice(null);
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4 py-10 transition-colors duration-200 dark:bg-[#151314]"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 65% 45% at 50% 0%, rgba(222, 205, 245, 0.24), transparent 70%), radial-gradient(ellipse 50% 40% at 85% 95%, rgba(76, 133, 119, 0.08), transparent 70%)",
      }}
    >
      <div className="absolute left-4 top-4">
        <Link
          to="/"
          className="inline-flex h-8 items-center gap-1.5 rounded-[4px] px-2.5 text-xs font-medium text-[#63595C] transition-colors duration-200 hover:bg-[#F3F0EA] hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:bg-[#231F20] dark:hover:text-[#F5F2EC]"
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
        className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#63595C] transition-colors duration-200 hover:bg-[#F3F0EA] hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:bg-[#231F20] dark:hover:text-[#F5F2EC] cursor-pointer"
      >
        {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="w-full max-w-lg"
      >
        <Card className="p-1 sm:p-2 shadow-sm">
          <CardContent className="space-y-5 p-6">
            <div className="flex items-center justify-between gap-3">
              <Link
                to="/"
                aria-label="FleetOps homepage"
                className="flex items-center gap-3 rounded-[4px] transition-opacity hover:opacity-90"
              >
                <BrandLogo size="lg" />
                <div>
                  <p className="text-sm font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
                    FleetOps
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
                    Maintenance &amp; Service Operations
                  </p>
                </div>
              </Link>
              <VehicleShowcase3D
                compact
                className="h-12 w-20 shrink-0"
                ariaLabel="Animated 3D fleet delivery vehicle"
              />
            </div>

            <div className="grid grid-cols-2 rounded-[5px] border border-[#63595C]/15 bg-[#F3F0EA] p-0.5 dark:border-[#DECDF5]/12 dark:bg-[#151314]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`rounded-[3px] py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer ${!isSignup
                  ? "bg-[#4C8577] text-white shadow-xs dark:bg-[#4C8577] dark:text-white"
                  : "text-[#63595C] hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:text-[#F5F2EC]"
                  }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError("");
                  setPendingNotice(null);
                }}
                className={`rounded-[3px] py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer ${isSignup
                  ? "bg-[#4C8577] text-white shadow-xs dark:bg-[#4C8577] dark:text-white"
                  : "text-[#63595C] hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:text-[#F5F2EC]"
                  }`}
              >
                Technician Signup
              </button>
            </div>

            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[#241F21] dark:text-[#F5F2EC]">
                {isSignup ? "Register as a Fleet Technician" : "Sign in to your account"}
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[#63595C] dark:text-[#B0A6A9]">
                {isSignup
                  ? "New technician registrations require Fleet Manager verification before access is enabled."
                  : "Track service intervals, bay assignments, and odometer logs in one place."}
              </p>
            </div>

            {pendingNotice && (
              <div className="rounded-[4px] border border-[#4C8577]/25 bg-[#4C8577]/10 px-3.5 py-3 text-xs text-[#2D554B] dark:border-[#4C8577]/35 dark:bg-[#4C8577]/15 dark:text-[#BCE0D6]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4C8577] dark:text-[#7BB5A7]" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Registration submitted for {pendingNotice.name}
                    </p>
                    <p className="text-[11px] leading-relaxed opacity-90">
                      Your technician account (<span className="font-mono">{pendingNotice.email}</span>
                      {pendingNotice.employeeId ? ` · ${pendingNotice.employeeId}` : ""}) is currently{" "}
                      <span className="font-semibold">Pending Approval</span>. You can sign in once
                      Fleet Manager Rajesh Sharma verifies your profile.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate={isSignup} className="space-y-3.5">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
                  {error}
                </div>
              )}

              {isSignup && (
                <>
                  <div className="flex items-center gap-2 rounded-lg border border-[#DECDF5] bg-[#DECDF5]/30 px-3 py-2 text-[11px] text-[#4C3F5E] dark:border-[#DECDF5]/20 dark:bg-[#DECDF5]/[0.06] dark:text-[#DECDF5]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#4C8577]" />
                    <span>
                      Role is restricted to <strong className="font-semibold">Technician</strong>. Fleet Manager onboarding is centrally controlled.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <InputField
                      id="name"
                      label="Full name"
                      type="text"
                      autoComplete="name"
                      placeholder="Rohan Kulkarni"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: "" }));
                      }}
                      error={fieldErrors.name}
                      required
                    />
                    <IndianPhoneField
                      id="phone"
                      label="Mobile number"
                      value={phone}
                      onChange={(val) => {
                        setPhone(val);
                        if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: "" }));
                      }}
                      error={fieldErrors.phone}
                      required
                    />
                  </div>
                </>
              )}

              <InputField
                id="email"
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="name@fleetops.in"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
                }}
                error={fieldErrors.email}
                required
              />

              {isSignup && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <InputField
                      id="specialty"
                      label="Trade specialty"
                      type="text"
                      placeholder="BS6 Diesel & Air Brakes"
                      value={specialty}
                      onChange={(e) => {
                        setSpecialty(e.target.value);
                        if (fieldErrors.specialty) setFieldErrors((p) => ({ ...p, specialty: "" }));
                      }}
                      error={fieldErrors.specialty}
                      required
                    />
                  </div>
                  <InputField
                    id="experienceYears"
                    label="Exp. (yrs)"
                    type="number"
                    min="0"
                    max="50"
                    value={experienceYears}
                    onChange={(e) => {
                      setExperienceYears(e.target.value);
                      if (fieldErrors.experienceYears) {
                        setFieldErrors((p) => ({ ...p, experienceYears: "" }));
                      }
                    }}
                    error={fieldErrors.experienceYears}
                    required
                  />
                </div>
              )}

              {isSignup && (
                <InputField
                  id="hubLocation"
                  label="Service hub / city"
                  type="text"
                  placeholder="Pune Chakan Hub"
                  value={hubLocation}
                  onChange={(e) => {
                    setHubLocation(e.target.value);
                    if (fieldErrors.location) setFieldErrors((p) => ({ ...p, location: "" }));
                  }}
                  error={fieldErrors.location}
                  required
                />
              )}

              <InputField
                id="password"
                label="Password"
                type="password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                placeholder={isSignup ? "e.g. TechPass123" : "Enter password"}
                hint={isSignup ? "Min 8 chars with uppercase, lowercase & number" : undefined}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
                }}
                error={fieldErrors.password}
                minLength={isSignup ? 8 : undefined}
                required
              />

              <Button type="submit" className="w-full" loading={submitting}>
                {isSignup ? "Submit for Manager Verification" : "Sign in"}
              </Button>
            </form>

            {!isSignup && (
              <div className="border-t border-[#63595C]/12 pt-4 dark:border-[#DECDF5]/10">
                <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#63595C] dark:text-[#B0A6A9]">
                  Demo accounts (click to fill)
                </p>
                <div className="space-y-2">
                  {DEMO_ACCOUNTS.map((acct) => (
                    <button
                      key={acct.email}
                      type="button"
                      onClick={() => fillDemo(acct.email, acct.password)}
                      className="flex w-full items-center justify-between rounded-[4px] border border-[#63595C]/12 bg-[#FAF9F6] px-3 py-2 text-left transition-all hover:border-[#C6AE82] hover:bg-[#F3F0EA]/70 dark:border-[#DECDF5]/10 dark:bg-[#151314] dark:hover:border-[#C6AE82]/45 dark:hover:bg-[#242022] cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="block text-xs font-semibold text-[#241F21] dark:text-[#F5F2EC]">
                            {acct.name}
                          </span>
                          {acct.badge && (
                            <span className="font-mono text-[10px] text-[#63595C]/80 dark:text-[#B0A6A9]/80">
                              {acct.badge}
                            </span>
                          )}
                        </div>
                        <span className="block truncate font-mono text-[11px] text-[#63595C] dark:text-[#B0A6A9]">
                          {acct.email}
                        </span>
                      </div>
                      <span className="ml-2 shrink-0 rounded-[3px] border border-[#C6AE82]/40 bg-white px-2 py-0.5 text-[11px] font-medium text-[#63595C] dark:border-[#C6AE82]/25 dark:bg-[#1D1A1B] dark:text-[#C6AE82]">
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
