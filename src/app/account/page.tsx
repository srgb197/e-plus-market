"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/lib/auth-context";
import { useStore } from "@/lib/store";

export default function AccountPage() {
  const router = useRouter();
  const { locale } = useStore();
  const {
    user,
    loading,
    firebaseReady,
    signUp,
    signIn,
    signOut,
    resendVerification,
    refreshVerification,
  } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const isAr = locale === "ar";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (mode === "signup") {
        if (!fullName.trim() || phone.trim().length < 7) {
          setError(
            isAr
              ? "يرجى إدخال الاسم الكامل ورقم هاتف صحيح."
              : "Please enter your full name and a valid phone number."
          );
          return;
        }
        const res = await signUp({ fullName, email, phone, password });
        if (res.error) {
          setError(res.error);
        } else {
          setNotice(
            isAr
              ? "تم إنشاء الحساب وإرسال رابط التحقق إلى بريدك الإلكتروني."
              : "Account created! A verification link has been sent to your email."
          );
        }
      } else {
        const res = await signIn(email, password);
        if (res.error) {
          setError(res.error);
        } else {
          router.push("/checkout");
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    const res = await resendVerification();
    setBusy(false);
    if (res.ok) setNotice(res.message);
    else setError(res.message);
  };

  const handleRefresh = async () => {
    setBusy(true);
    const ok = await refreshVerification();
    setBusy(false);
    if (ok) {
      setNotice(isAr ? "تم التحقق من بريدك الإلكتروني!" : "Email verified! You can now checkout.");
    } else {
      setError(
        isAr
          ? "لم يتم التحقق بعد. افتح الرابط المرسل إلى بريدك الإلكتروني ثم اضغط تحديث."
          : "Not verified yet. Open the link in your email inbox, then tap refresh."
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12 sm:px-6">
        <div className="animate-fade-up w-full rounded-3xl border border-line bg-surface p-7 soft-shadow sm:p-9">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 size={24} className="animate-spin text-navy" />
            </div>
          ) : user ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-ink">
                    {isAr ? "حسابي" : "My Account"}
                  </h1>
                  <p className="mt-0.5 text-sm text-ink-muted">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-line bg-background px-3 text-xs font-semibold text-signal-red hover:border-signal-red"
                >
                  <LogOut size={14} />
                  {isAr ? "خروج" : "Sign out"}
                </button>
              </div>

              <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-background text-sm">
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-ink-muted">{isAr ? "الاسم" : "Name"}</dt>
                  <dd className="font-semibold text-ink">{user.fullName || "—"}</dd>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-ink-muted">{isAr ? "الهاتف" : "Phone"}</dt>
                  <dd dir="ltr" className="font-mono text-ink">
                    {user.phone || "—"}
                  </dd>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <dt className="text-ink-muted">{isAr ? "حالة البريد" : "Email status"}</dt>
                  <dd
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      user.emailVerified
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {user.emailVerified ? (
                      <>
                        <CheckCircle2 size={15} />
                        {isAr ? "موثق" : "Verified"}
                      </>
                    ) : (
                      <>
                        <ShieldAlert size={15} />
                        {isAr ? "بانتظار التحقق" : "Pending verification"}
                      </>
                    )}
                  </dd>
                </div>
              </dl>

              {!user.emailVerified && (
                <div className="space-y-3 rounded-2xl border border-amber-300/70 bg-amber-50/70 p-4 dark:border-amber-700/70 dark:bg-amber-950/30">
                  <div className="flex items-start gap-2.5 text-xs font-semibold leading-relaxed text-amber-900 dark:text-amber-200">
                    <MailCheck size={16} className="mt-0.5 shrink-0" />
                    <span>
                      {isAr
                        ? "يجب تأكيد بريدك الإلكتروني لإتمام الطلب. افتح الرابط المرسل إلى بريدك ثم اضغط تحديث."
                        : "Verify your email to unlock checkout. Open the link sent to your inbox, then tap refresh."}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleRefresh}
                      className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#071A4A] px-4 text-xs font-semibold text-white hover:bg-[#0E2C73] disabled:opacity-60 dark:bg-navy"
                    >
                      <RefreshCw size={13} className={busy ? "animate-spin" : ""} />
                      {isAr ? "تحديث الحالة" : "I verified — refresh"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleResend}
                      className="h-10 rounded-xl border border-line bg-surface px-4 text-xs font-semibold text-ink hover:border-navy disabled:opacity-60"
                    >
                      {isAr ? "إعادة الإرسال" : "Resend link"}
                    </button>
                  </div>
                </div>
              )}

              {notice && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                  {notice}
                </div>
              )}
              {error && (
                <div className="rounded-xl border border-signal-red/40 bg-signal-red/10 px-3.5 py-2.5 text-xs font-semibold text-signal-red">
                  {error}
                </div>
              )}

              <Link
                href="/checkout"
                className="flex h-12 w-full items-center justify-center rounded-xl bg-signal-red text-sm font-bold text-white hover:bg-signal-red-hover"
              >
                {isAr ? "الذهاب إلى إتمام الطلب" : "Go to checkout"}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h1 className="text-2xl font-bold text-ink">
                  {mode === "signup"
                    ? isAr
                      ? "إنشاء حساب"
                      : "Create account"
                    : isAr
                    ? "تسجيل الدخول"
                    : "Sign in"}
                </h1>
                <p className="mt-1 text-xs text-ink-muted">
                  {isAr
                    ? "مطلوب لتأكيد بريدك الإلكتروني وإتمام الطلب."
                    : "Required to verify your email and complete checkout."}
                </p>
              </div>

              {!firebaseReady && (
                <div className="rounded-xl border border-amber-300/70 bg-amber-50/70 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                  Firebase config keys are not added yet (<code>.env.local</code> / Vercel).
                </div>
              )}

              <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-background p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError("");
                  }}
                  className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                    mode === "signin"
                      ? "bg-[#071A4A] text-white dark:bg-navy"
                      : "text-ink-secondary"
                  }`}
                >
                  {isAr ? "تسجيل الدخول" : "Sign in"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                  className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                    mode === "signup"
                      ? "bg-[#071A4A] text-white dark:bg-navy"
                      : "text-ink-secondary"
                  }`}
                >
                  {isAr ? "حساب جديد" : "Sign up"}
                </button>
              </div>

              {mode === "signup" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                      {isAr ? "الاسم الكامل" : "Full name"} *
                    </label>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                      {isAr ? "رقم الهاتف" : "Phone number"} *
                    </label>
                    <input
                      required
                      type="tel"
                      dir="ltr"
                      placeholder="+962 79 000 0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  {isAr ? "البريد الإلكتروني" : "Email address"} *
                </label>
                <input
                  required
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-secondary">
                  {isAr ? "كلمة المرور" : "Password"} *
                </label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-signal-red/40 bg-signal-red/10 px-3.5 py-2.5 text-xs font-semibold text-signal-red">
                  {error}
                </div>
              )}
              {notice && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-signal-red text-sm font-bold text-white transition-colors hover:bg-signal-red-hover disabled:opacity-60"
              >
                {busy && <Loader2 size={16} className="animate-spin" />}
                <span>
                  {mode === "signup"
                    ? isAr
                      ? "إنشاء حساب وإرسال رابط التحقق"
                      : "Create account & send verify link"
                    : isAr
                    ? "تسجيل الدخول"
                    : "Sign in"}
                </span>
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
