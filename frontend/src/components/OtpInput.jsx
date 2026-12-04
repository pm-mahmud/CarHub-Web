import { useEffect, useRef, useState } from "react";

// 6 ta alada box — type korle porer box e jay, Backspace e ager box e, paste korle shob bhore.
export function OtpInput({ value, onChange, length = 6, autoFocus = true }) {
  const refs = useRef([]);
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const setAt = (i, d) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, length));
  };

  const handleChange = (i, e) => {
    const v = e.target.value.replace(/\D/g, "");
    if (!v) return setAt(i, "");
    if (v.length > 1) {
      // Paste / autofill: shob box ek shathe bhori.
      const merged = (digits.slice(0, i).join("") + v).slice(0, length);
      onChange(merged);
      refs.current[Math.min(merged.length, length - 1)]?.focus();
      return;
    }
    setAt(i, v);
    if (i < length - 1) refs.current[i + 1]?.focus();
  };

  const handleKey = (i, e) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) {
      setAt(i - 1, "");
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
  };

  return (
    <div className="flex justify-between gap-2" role="group" aria-label="Verification code">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={d}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKey(i, e)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`Digit ${i + 1}`}
          className="input h-14 w-full max-w-14 p-0 text-center text-2xl font-extrabold tracking-normal"
        />
      ))}
    </div>
  );
}

// "Resend code" button — 60 second countdown shoho.
export function ResendButton({ onResend, seconds = 60 }) {
  const [left, setLeft] = useState(seconds);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const click = async () => {
    setBusy(true);
    try {
      await onResend();
      setLeft(seconds);
    } finally {
      setBusy(false);
    }
  };

  return left > 0 ? (
    <span className="text-sm text-slate-500">Resend code in {left}s</span>
  ) : (
    <button type="button" onClick={click} disabled={busy} className="text-sm font-semibold text-brand hover:underline">
      {busy ? "Sending..." : "Resend code"}
    </button>
  );
}
