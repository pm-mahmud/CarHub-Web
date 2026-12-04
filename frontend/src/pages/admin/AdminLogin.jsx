import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Lock, Mail, MailCheck, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { http, errorMessage } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { Logo } from "../../components/layout/Navbar";
import { OtpInput, ResendButton } from "../../components/OtpInput";
import { IconInput } from "../AuthPages";

// Alada admin login — dhap 1: email + password, dhap 2: email e pathano 6-digit code.
function AdminLogin() {
  const { user, isAdmin, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: "", password: "" });
  const [otpEmail, setOtpEmail] = useState(null); // null = dhap 1
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const from = location.state?.from?.pathname?.startsWith("/admin")
    ? location.state.from.pathname
    : "/admin";

  if (user && isAdmin) return <Navigate to={from} replace />;

  const finish = (data) => {
    login(data);
    toast.success("Welcome to the admin panel");
    navigate(from, { replace: true });
  };

  const submitPassword = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await http.post("/auth/admin/login", values);
      if (data.otpRequired) {
        setOtpEmail(data.email);
        toast.success(data.message);
      } else finish(data);
    } catch (err) {
      toast.error(errorMessage(err, "Login failed"));
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e) => {
    e.preventDefault();
    if (code.length !== 6) return toast.error("Enter the 6-digit code");
    setBusy(true);
    try {
      const { data } = await http.post("/auth/admin/verify", { email: otpEmail, code });
      finish(data);
    } catch (err) {
      toast.error(errorMessage(err, "Verification failed"));
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    try {
      await http.post("/auth/resend-otp", { email: otpEmail, purpose: "admin_login" });
      toast.success("New code sent");
    } catch (err) {
      toast.error(errorMessage(err, "Could not resend"));
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-4 py-12">
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand/25 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-gold-500/20 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo light />
        </div>
        <div className="rounded-3xl bg-cream-50 p-8 shadow-lift">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-ink text-cream-100">
            {otpEmail ? <MailCheck className="h-7 w-7" /> : <ShieldCheck className="h-7 w-7" />}
          </span>

          {!otpEmail ? (
            <>
              <h1 className="mt-4 text-center text-2xl font-extrabold">Admin login</h1>
              <p className="mt-1 text-center text-sm text-slate-500">Restricted area — authorised staff only.</p>

              {user && !isAdmin && (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm text-amber-800">
                  You're logged in as <b>{user.name}</b>, which is not an admin account.
                </p>
              )}

              <form onSubmit={submitPassword} className="mt-6 space-y-4">
                <label className="block">
                  <span className="label">Admin email</span>
                  <IconInput icon={Mail} type="email" autoComplete="username" required placeholder="admin@carhub.com"
                    value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} />
                </label>
                <label className="block">
                  <span className="label">Password</span>
                  <IconInput icon={Lock} type="password" autoComplete="current-password" required placeholder="••••••••"
                    value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} />
                </label>
                <button disabled={busy} className="btn btn-dark btn-lg w-full">
                  {busy ? "Verifying..." : "Continue"}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="mt-4 text-center text-2xl font-extrabold">Enter security code</h1>
              <p className="mt-1 text-center text-sm text-slate-500">
                We sent a 6-digit code to <b className="text-ink">{otpEmail}</b>
              </p>
              <form onSubmit={submitCode} className="mt-6 space-y-4">
                <OtpInput value={code} onChange={setCode} />
                <button disabled={busy || code.length !== 6} className="btn btn-dark btn-lg w-full">
                  {busy ? "Checking..." : "Enter admin panel"}
                </button>
                <div className="flex items-center justify-between">
                  <button type="button" className="text-sm text-slate-500 hover:text-ink"
                    onClick={() => { setOtpEmail(null); setCode(""); }}>
                    ← Back
                  </button>
                  <ResendButton onResend={resend} />
                </div>
              </form>
            </>
          )}
        </div>
        <Link to="/" className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to website
        </Link>
      </div>
    </div>
  );
}

export default AdminLogin;
