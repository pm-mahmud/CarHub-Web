import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Lock, Mail, MailCheck, User } from "lucide-react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../api";
import { useAuth } from "../context/AuthContext";
import { Logo } from "../components/layout/Navbar";
import { OtpInput, ResendButton } from "../components/OtpInput";

const PASSWORD_PATTERN = "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}";

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-8 text-center text-sm text-slate-600">{footer}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <img src="/hero.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
        <div className="absolute bottom-0 p-12 text-white">
          <p className="text-3xl font-extrabold leading-tight">
            Buy smart. Sell fast.
            <br /> All in one place.
          </p>
          <p className="mt-3 max-w-md text-slate-300">
            Verified listings, direct chat with sellers and free listings for everyone.
          </p>
        </div>
      </div>
    </div>
  );
}

export function IconInput({ icon: Icon, type = "text", ...props }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input className="input py-3 pl-10 pr-10" type={isPassword && show ? "text" : type} {...props} />
      {isPassword && (
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-ink">
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      )}
    </div>
  );
}

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const from = location.state?.from?.pathname || "/";

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await http.post("/auth/login", values);
      login(data);
      toast.success(`Welcome back, ${data.name}!`);
      navigate(from, { replace: true });
    } catch (err) {
      if (err.response?.data?.needsVerification) {
        toast(err.response.data.message, { icon: "📧" });
        navigate("/verify-email", { state: { email: err.response.data.email, from: location.state?.from } });
      } else toast.error(errorMessage(err, "Login failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to buy, sell and chat with sellers."
      footer={
        <>
          New to CarHub?{" "}
          <Link to="/register" state={location.state} className="font-semibold text-brand hover:underline">
            Create an account
          </Link>
          <p className="mt-3 text-xs">
            Are you an admin? <Link to="/admin/login" className="font-semibold hover:underline">Admin login</Link>
          </p>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="label">Email</span>
          <IconInput icon={Mail} type="email" autoComplete="email" required placeholder="you@example.com"
            value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
        </label>
        <label className="block">
          <span className="label flex items-center justify-between">
            Password
            <Link to="/forgot-password" state={{ email: values.email }} className="text-xs font-semibold text-brand hover:underline">
              Forgot password?
            </Link>
          </span>
          <IconInput icon={Lock} type="password" autoComplete="current-password" required placeholder="••••••••"
            value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} />
        </label>
        <button disabled={busy} className="btn btn-primary btn-lg w-full">
          {busy ? "Logging in..." : "Log in"}
        </button>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ username: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const from = location.state?.from?.pathname || "/";

  if (user) return <Navigate to={from} replace />;

  const set = (k) => (e) => setValues({ ...values, [k]: e.target.value });
  const checks = [
    [values.password.length >= 8, "8+ characters"],
    [/[A-Z]/.test(values.password), "Uppercase"],
    [/[a-z]/.test(values.password), "Lowercase"],
    [/\d/.test(values.password), "Number"],
  ];

  const submit = async (e) => {
    e.preventDefault();
    if (values.password !== values.confirm) return toast.error("Passwords do not match");
    setBusy(true);
    try {
      const { confirm: _confirm, ...body } = values;
      const { data } = await http.post("/auth/register", body);
      toast.success(data.message);
      navigate("/verify-email", { state: { email: data.email, from: location.state?.from } });
    } catch (err) {
      toast.error(errorMessage(err, "Registration failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join CarHub to list your car or buy your next one."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" state={location.state} className="font-semibold text-brand hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="label">Full name</span>
          <IconInput icon={User} autoComplete="name" required minLength={2} maxLength={100} placeholder="Your name"
            value={values.username} onChange={set("username")} />
        </label>
        <label className="block">
          <span className="label">Email</span>
          <IconInput icon={Mail} type="email" autoComplete="email" required placeholder="you@example.com"
            value={values.email} onChange={set("email")} />
        </label>
        <label className="block">
          <span className="label">Password</span>
          <IconInput icon={Lock} type="password" autoComplete="new-password" required pattern={PASSWORD_PATTERN}
            title="At least 8 characters with uppercase, lowercase and a number" placeholder="Create a password"
            value={values.password} onChange={set("password")} />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {checks.map(([ok, label]) => (
            <span key={label} className={`badge ${ok ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
              {ok ? "✓" : "•"} {label}
            </span>
          ))}
        </div>
        <label className="block">
          <span className="label">Confirm password</span>
          <IconInput icon={Lock} type="password" autoComplete="new-password" required placeholder="Repeat password"
            value={values.confirm} onChange={set("confirm")} />
        </label>
        <button disabled={busy} className="btn btn-primary btn-lg w-full">
          {busy ? "Creating account..." : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}

// ===================== Email verify (OTP) =====================
export function VerifyEmail() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;
  const from = location.state?.from?.pathname || "/";
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={from} replace />;
  if (!email) return <Navigate to="/login" replace />;

  const submit = async (e) => {
    e?.preventDefault();
    if (code.length !== 6) return toast.error("Enter the 6-digit code");
    setBusy(true);
    try {
      const { data } = await http.post("/auth/verify-email", { email, code });
      login(data);
      toast.success("Email verified — welcome to CarHub! 🎉");
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err, "Verification failed"));
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      await http.post("/auth/resend-otp", { email, purpose: "verify" });
      toast.success("New code sent");
    } catch (err) {
      toast.error(errorMessage(err, "Could not resend"));
    }
  };

  return (
    <AuthShell
      title="Check your email"
      subtitle={
        <>
          We sent a 6-digit code to <b className="text-ink">{email}</b>. Enter it below to activate
          your account.
        </>
      }
      footer={
        <Link to="/register" className="font-semibold text-brand hover:underline">
          Use a different email
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft">
          <MailCheck className="h-7 w-7 text-brand" />
        </span>
        <OtpInput value={code} onChange={setCode} />
        <button disabled={busy || code.length !== 6} className="btn btn-primary btn-lg w-full">
          {busy ? "Verifying..." : "Verify email"}
        </button>
        <div className="text-center">
          <ResendButton onResend={resend} />
        </div>
        <p className="text-center text-xs text-slate-500">
          The code expires in 10 minutes. Check your spam folder too.
        </p>
      </form>
    </AuthShell>
  );
}

// ===================== Forgot password (OTP) =====================
export function ForgotPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState(location.state?.email || "");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState({ newPassword: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  const sendCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await http.post("/auth/forgot-password", { email });
      toast.success(data.message);
      setStep("reset");
    } catch (err) {
      toast.error(errorMessage(err, "Could not send code"));
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    if (code.length !== 6) return toast.error("Enter the 6-digit code");
    if (pw.newPassword !== pw.confirm) return toast.error("Passwords do not match");
    setBusy(true);
    try {
      const { data } = await http.post("/auth/reset-password", {
        email,
        code,
        newPassword: pw.newPassword,
      });
      toast.success(data.message);
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(errorMessage(err, "Reset failed"));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      await http.post("/auth/resend-otp", { email, purpose: "reset" });
      toast.success("New code sent");
    } catch (err) {
      toast.error(errorMessage(err, "Could not resend"));
    }
  };

  return (
    <AuthShell
      title={step === "email" ? "Forgot your password?" : "Set a new password"}
      subtitle={
        step === "email" ? (
          "Enter your email and we'll send you a 6-digit code."
        ) : (
          <>
            Enter the code sent to <b className="text-ink">{email}</b> and choose a new password.
          </>
        )
      }
      footer={
        <Link to="/login" className="font-semibold text-brand hover:underline">
          Back to login
        </Link>
      }
    >
      {step === "email" ? (
        <form onSubmit={sendCode} className="space-y-4">
          <label className="block">
            <span className="label">Email</span>
            <IconInput icon={Mail} type="email" autoComplete="email" required placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button disabled={busy} className="btn btn-primary btn-lg w-full">
            {busy ? "Sending..." : "Send code"}
          </button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-4">
          <div>
            <span className="label">Verification code</span>
            <OtpInput value={code} onChange={setCode} />
            <div className="mt-2 text-right">
              <ResendButton onResend={resend} />
            </div>
          </div>
          <label className="block">
            <span className="label">New password</span>
            <IconInput icon={KeyRound} type="password" autoComplete="new-password" required pattern={PASSWORD_PATTERN}
              title="At least 8 characters with uppercase, lowercase and a number" placeholder="New password"
              value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
          </label>
          <label className="block">
            <span className="label">Confirm new password</span>
            <IconInput icon={KeyRound} type="password" autoComplete="new-password" required placeholder="Repeat password"
              value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </label>
          <button disabled={busy} className="btn btn-primary btn-lg w-full">
            {busy ? "Saving..." : "Reset password"}
          </button>
          <button type="button" onClick={() => { setStep("email"); setCode(""); }}
            className="w-full text-sm text-slate-500 hover:text-ink">
            Use a different email
          </button>
        </form>
      )}
    </AuthShell>
  );
}
