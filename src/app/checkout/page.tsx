"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  LocateFixed,
  Lock,
  MailCheck,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { buildGoogleMapsUrl, formatMoney, isValidMapsUrl } from "@/lib/format";
import {
  detectProvinceFromCoords,
  getShippingFeeByProvince,
  JORDAN_PROVINCES,
  parseCoordsFromMapsUrl,
} from "@/lib/jordan";
import { t } from "@/lib/i18n";
import type { Order, PaymentMethod } from "@/lib/types";

export default function CheckoutPage() {
  const { cart, cartSubtotal, placeOrder, locale } = useStore();
  const { user, loading: authLoading, firebaseReady, resendVerification, refreshVerification } = useAuth();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    setCustomerName((prev) => prev || user.fullName || "");
    setCustomerPhone((prev) => prev || user.phone || "");
    setCustomerEmail((prev) => prev || user.email || "");
  }, [user]);
  const [provinceId, setProvinceId] = useState<string>("amman");
  const [provinceAutoDetected, setProvinceAutoDetected] = useState(false);
  const [shippingCity, setShippingCity] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [locationLat, setLocationLat] = useState<number | undefined>(undefined);
  const [locationLng, setLocationLng] = useState<number | undefined>(undefined);
  const [mapsUrl, setMapsUrl] = useState("");
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash on Delivery");
  const [cliqSenderName, setCliqSenderName] = useState("");
  const [cliqProofImage, setCliqProofImage] = useState("");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const geoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const geoCanceledRef = useRef(false);

  useEffect(() => {
    return () => {
      if (geoTimeoutRef.current) clearTimeout(geoTimeoutRef.current);
    };
  }, []);

  const selectedProvince =
    JORDAN_PROVINCES.find((p) => p.id === provinceId) ?? JORDAN_PROVINCES[0];
  const shipping = cartSubtotal === 0 ? 0 : getShippingFeeByProvince(provinceId);
  const total = cartSubtotal + shipping;
  const hasValidPin = isValidMapsUrl(mapsUrl);

  const applyCoords = (lat: number, lng: number, setUrl: boolean) => {
    setLocationLat(lat);
    setLocationLng(lng);
    if (setUrl) {
      setMapsUrl(buildGoogleMapsUrl(lat, lng));
    }
    const detected = detectProvinceFromCoords(lat, lng);
    setProvinceId(detected.id);
    setProvinceAutoDetected(true);
  };

  const handleMapsUrlChange = (val: string) => {
    setMapsUrl(val);
    const parsed = parseCoordsFromMapsUrl(val);
    if (parsed) {
      applyCoords(parsed.lat, parsed.lng, false);
    }
  };

  const cancelLocating = () => {
    geoCanceledRef.current = true;
    if (geoTimeoutRef.current) {
      clearTimeout(geoTimeoutRef.current);
      geoTimeoutRef.current = null;
    }
    setLocating(false);
  };

  const handleGetCurrentLocation = () => {
    setGeoError("");
    if (typeof window !== "undefined" && !window.isSecureContext) {
      setGeoError(
        locale === "ar"
          ? "تحديد الموقع على آيفون يتطلب رابط HTTPS آمن (مثل رابط Vercel). افتح الموقع عبر https:// أو الصق رابط خرائط جوجل أدناه."
          : "iPhone Chrome/Safari blocks GPS on plain http:// links. Open this site via https:// (your Vercel link) or paste your Google Maps link below."
      );
      return;
    }
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoError(t(locale, "errorGeoUnsupported"));
      return;
    }
    if (geoTimeoutRef.current) clearTimeout(geoTimeoutRef.current);
    geoCanceledRef.current = false;
    setLocating(true);

    // Hard 15s total safety guard so mobile/desktop browsers never hang forever
    geoTimeoutRef.current = setTimeout(() => {
      if (!geoCanceledRef.current) {
        geoCanceledRef.current = true;
        setLocating(false);
        setGeoError(t(locale, "errorGeoTimeout"));
      }
    }, 15000);

    const onSuccess = (pos: GeolocationPosition) => {
      if (geoCanceledRef.current) return;
      if (geoTimeoutRef.current) clearTimeout(geoTimeoutRef.current);
      applyCoords(pos.coords.latitude, pos.coords.longitude, true);
      setLocating(false);
      setError("");
    };

    const onPermissionOrFail = (err: GeolocationPositionError, isFallback: boolean) => {
      if (geoCanceledRef.current) return;
      if (err.code === err.PERMISSION_DENIED) {
        if (geoTimeoutRef.current) clearTimeout(geoTimeoutRef.current);
        setLocating(false);
        setGeoError(
          locale === "ar"
            ? "تم رفض إذن الموقع. على آيفون: الإعدادات ← الخصوصية ← خدمات الموقع ← Chrome ← أثناء الاستخدام، أو الصق رابط خرائط جوجل."
            : "Location permission denied. On iPhone: Settings → Privacy & Security → Location Services → Chrome → While Using the App, or paste your Google Maps link."
        );
        return;
      }
      if (!isFallback) {
        // Retry once with lower-accuracy fast network fix (great for iPhone indoors)
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          (err2) => onPermissionOrFail(err2, true),
          { enableHighAccuracy: false, timeout: 7000, maximumAge: 120000 }
        );
        return;
      }
      if (geoTimeoutRef.current) clearTimeout(geoTimeoutRef.current);
      setLocating(false);
      setGeoError(
        err.code === err.TIMEOUT ? t(locale, "errorGeoTimeout") : t(locale, "errorGeoDenied")
      );
    };

    try {
      navigator.geolocation.getCurrentPosition(
        onSuccess,
        (err) => onPermissionOrFail(err, false),
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 30000 }
      );
    } catch {
      if (geoTimeoutRef.current) clearTimeout(geoTimeoutRef.current);
      setLocating(false);
      setGeoError(t(locale, "errorGeoUnsupported"));
    }
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCliqProofImage(reader.result);
        setError("");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || customerPhone.trim().length < 7) {
      setError(t(locale, "errorRequiredFields"));
      return;
    }
    if (!hasValidPin) {
      setError(t(locale, "errorLocationRequired"));
      return;
    }
    if (
      paymentMethod === "CliQ (On Checkout)" &&
      (!cliqSenderName.trim() || !cliqProofImage)
    ) {
      setError(t(locale, "errorCliqRequired"));
      return;
    }

    setError("");
    const order = placeOrder({
      customerName,
      customerPhone,
      customerEmail: customerEmail.trim() || undefined,
      provinceId: selectedProvince.id,
      provinceName: selectedProvince.en,
      shippingCity: shippingCity.trim() || undefined,
      shippingAddress: shippingAddress.trim() || undefined,
      locationLat,
      locationLng,
      mapsUrl: mapsUrl.trim(),
      paymentMethod,
      cliqSenderName: paymentMethod === "CliQ (On Checkout)" ? cliqSenderName : undefined,
      cliqProofImage: paymentMethod === "CliQ (On Checkout)" ? cliqProofImage : undefined,
    });
    setPlacedOrder(order);
  };

  if (placedOrder) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <Header />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-14 sm:px-6">
          <div className="animate-fade-up rounded-2xl border border-line bg-surface p-8 soft-shadow">
            <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={24} strokeWidth={1.75} />
              <span className="text-sm font-semibold">{t(locale, "orderConfirmed")}</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-[-0.02em] text-ink">
              {t(locale, "orderRecorded")} ({placedOrder.orderNumber})
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">{t(locale, "orderRecordedBody")}</p>

            {placedOrder.paymentMethod === "CliQ (On Checkout)" && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                <Clock size={16} className="mt-0.5 shrink-0" />
                <span>{t(locale, "orderCliqPendingNote")}</span>
              </div>
            )}

            <dl className="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line bg-background text-sm">
              <div className="flex justify-between px-4 py-3">
                <dt className="text-ink-muted">{t(locale, "fullName")}</dt>
                <dd className="font-medium text-ink">{placedOrder.customerName}</dd>
              </div>
              <div className="flex justify-between px-4 py-3">
                <dt className="text-ink-muted">{t(locale, "phone")}</dt>
                <dd dir="ltr" className="font-mono text-ink">
                  {placedOrder.customerPhone}
                </dd>
              </div>
              <div className="flex justify-between px-4 py-3">
                <dt className="text-ink-muted">{t(locale, "provinceLabel")}</dt>
                <dd className="font-medium text-ink">
                  {placedOrder.provinceName} ({formatMoney(placedOrder.shipping, locale)})
                </dd>
              </div>
              <div className="flex justify-between px-4 py-3">
                <dt className="text-ink-muted">{t(locale, "paymentTitle")}</dt>
                <dd className="font-medium text-ink">{placedOrder.paymentMethod}</dd>
              </div>
              <div className="flex justify-between px-4 py-3">
                <dt className="text-ink-muted">{t(locale, "total")}</dt>
                <dd className="font-mono font-bold tabular-nums text-navy">
                  {formatMoney(placedOrder.total, locale)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/"
                className="flex h-11 items-center rounded-xl bg-[#071A4A] px-5 text-sm font-semibold text-white hover:bg-[#0E2C73] dark:bg-navy"
              >
                {t(locale, "continueShopping")}
              </Link>
              <a
                href={placedOrder.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-5 text-sm font-semibold text-ink hover:border-navy"
              >
                <ExternalLink size={15} strokeWidth={1.75} />
                {t(locale, "openMaps")}
              </a>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-navy"
        >
          <ArrowLeft size={16} strokeWidth={1.75} className="rtl:rotate-180" />
          {t(locale, "backToStore")}
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">
          {t(locale, "checkoutTitle")}
        </h1>

        {cart.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-12 text-center soft-shadow">
            <p className="text-sm text-ink-secondary">{t(locale, "emptyCartTitle")}</p>
            <Link
              href="/"
              className="mt-4 inline-flex h-11 items-center rounded-xl bg-[#071A4A] px-5 text-sm font-semibold text-white hover:bg-[#0E2C73] dark:bg-navy"
            >
              {t(locale, "continueShopping")}
            </Link>
          </div>
        ) : authLoading ? (
          <div className="mt-6 flex justify-center rounded-2xl border border-line bg-surface p-12">
            <Loader2 size={24} className="animate-spin text-navy" />
          </div>
        ) : !user ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-8 text-center soft-shadow sm:p-12">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#071A4A] text-white dark:bg-navy">
              <Lock size={22} />
            </div>
            <h2 className="text-xl font-bold text-ink">
              {locale === "ar" ? "سجّل دخولك لإتمام الطلب" : "Sign in required to checkout"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary">
              {locale === "ar"
                ? "يجب إنشاء حساب باستخدام البريد الإلكتروني ورقم الهاتف وكلمة المرور وتأكيد بريدك الإلكتروني قبل إتمام الطلب."
                : "Create an account with your email, phone number, and password, and verify your email before placing an order."}
            </p>
            {!firebaseReady && (
              <p className="mx-auto mt-3 max-w-md rounded-xl border border-amber-300/70 bg-amber-50/70 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                Firebase environment variables are not connected yet.
              </p>
            )}
            <Link
              href="/account"
              className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-signal-red px-7 text-sm font-bold text-white hover:bg-signal-red-hover"
            >
              {locale === "ar" ? "تسجيل الدخول / إنشاء حساب" : "Sign in / Create account"}
            </Link>
          </div>
        ) : !user.emailVerified ? (
          <div className="mt-6 rounded-2xl border border-amber-300/80 bg-surface p-8 text-center soft-shadow sm:p-12">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              <MailCheck size={24} />
            </div>
            <h2 className="text-xl font-bold text-ink">
              {locale === "ar" ? "يرجى تأكيد بريدك الإلكتروني" : "Verify your email to checkout"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary">
              {locale === "ar"
                ? `أرسلنا رابط تحقق إلى ${user.email}. افتح الرابط ثم اضغط تحديث.`
                : `We sent a verification link to ${user.email}. Open it in your inbox, then tap refresh.`}
            </p>
            {verifyMsg && (
              <p className="mx-auto mt-3 max-w-md text-xs font-semibold text-navy">{verifyMsg}</p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  const ok = await refreshVerification();
                  setVerifyBusy(false);
                  setVerifyMsg(
                    ok
                      ? "Email verified!"
                      : locale === "ar"
                      ? "لم يتم التحقق بعد. افتح الرابط أولاً."
                      : "Still not verified. Click the link in your email first."
                  );
                }}
                className="flex h-11 items-center gap-2 rounded-xl bg-[#071A4A] px-5 text-sm font-semibold text-white hover:bg-[#0E2C73] dark:bg-navy"
              >
                <RefreshCw size={15} className={verifyBusy ? "animate-spin" : ""} />
                {locale === "ar" ? "تم التحقق — تحديث" : "I verified — refresh"}
              </button>
              <button
                type="button"
                disabled={verifyBusy}
                onClick={async () => {
                  setVerifyBusy(true);
                  const r = await resendVerification();
                  setVerifyBusy(false);
                  setVerifyMsg(r.message);
                }}
                className="h-11 rounded-xl border border-line bg-background px-5 text-sm font-semibold text-ink hover:border-navy"
              >
                {locale === "ar" ? "إعادة إرسال الرابط" : "Resend link"}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
              {/* Contact */}
              <div className="rounded-2xl border border-line bg-surface p-6 soft-shadow">
                <h2 className="text-base font-bold text-ink">{t(locale, "contactTitle")}</h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="chk-name" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                      {t(locale, "fullName")} *
                    </label>
                    <input
                      id="chk-name"
                      name="customerName"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-phone" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                      {t(locale, "phone")} *
                    </label>
                    <input
                      id="chk-phone"
                      name="customerPhone"
                      type="tel"
                      dir="ltr"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder={t(locale, "phonePlaceholder")}
                      className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="chk-email" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                      {t(locale, "emailOptional")}
                    </label>
                    <input
                      id="chk-email"
                      name="customerEmail"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Forced Google Maps Location Pin + Auto Province Shipping */}
              <div className="rounded-2xl border border-line bg-surface p-6 soft-shadow">
                <div className="flex items-center gap-2">
                  <MapPin size={18} strokeWidth={2} className="text-signal-red" />
                  <h2 className="text-base font-bold text-ink">{t(locale, "locationTitle")}</h2>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  {t(locale, "locationRequiredHint")}
                </p>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={handleGetCurrentLocation}
                    disabled={locating}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#071A4A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0E2C73] disabled:opacity-70 dark:bg-navy"
                  >
                    {locating ? (
                      <Loader2 size={17} strokeWidth={2} className="animate-spin" />
                    ) : (
                      <LocateFixed size={17} strokeWidth={2} />
                    )}
                    <span>
                      {locating ? t(locale, "locating") : t(locale, "useCurrentLocation")}
                    </span>
                  </button>
                  {locating && (
                    <button
                      type="button"
                      onClick={cancelLocating}
                      className="h-12 rounded-xl border border-line bg-background px-4 text-sm font-semibold text-ink hover:border-signal-red hover:text-signal-red"
                    >
                      {t(locale, "cancelLocate")}
                    </button>
                  )}
                </div>

                {geoError && (
                  <p className="mt-2.5 rounded-xl border border-signal-red/40 bg-signal-red/10 px-3.5 py-2 text-xs font-medium text-signal-red">
                    {geoError}
                  </p>
                )}

                <div className="mt-4">
                  <label htmlFor="chk-maps" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                    {t(locale, "mapsLinkLabel")} *
                  </label>
                  <input
                    id="chk-maps"
                    name="mapsUrl"
                    type="url"
                    dir="ltr"
                    required
                    value={mapsUrl}
                    onChange={(e) => handleMapsUrlChange(e.target.value)}
                    placeholder={t(locale, "mapsLinkPlaceholder")}
                    className={`h-11 w-full rounded-xl border bg-background px-3.5 text-sm text-ink focus:bg-surface focus:outline-none ${
                      hasValidPin ? "border-emerald-500" : "border-line focus:border-navy"
                    }`}
                  />
                  {hasValidPin && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {t(locale, "locationSaved")}
                      </span>
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-navy hover:underline"
                      >
                        <ExternalLink size={12} strokeWidth={1.75} />
                        {t(locale, "openMaps")}
                      </a>
                    </div>
                  )}
                </div>

                <div className="mt-4 border-t border-line pt-4">
                  <div className="flex items-center justify-between">
                    <label htmlFor="chk-province" className="text-xs font-semibold text-ink-secondary">
                      {t(locale, "provinceLabel")}
                    </label>
                    {provinceAutoDetected && (
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        {t(locale, "provinceAutoHint")}
                      </span>
                    )}
                  </div>
                  <select
                    id="chk-province"
                    name="provinceId"
                    value={provinceId}
                    onChange={(e) => {
                      setProvinceId(e.target.value);
                      setProvinceAutoDetected(false);
                    }}
                    className="mt-1.5 h-11 w-full rounded-xl border border-line bg-background px-3.5 text-sm font-medium text-ink focus:border-navy focus:outline-none"
                  >
                    {JORDAN_PROVINCES.map((prov) => (
                      <option key={prov.id} value={prov.id}>
                        {locale === "ar" ? prov.ar : prov.en} — {formatMoney(prov.fee, locale)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="chk-city" className="mb-1.5 block text-xs font-medium text-ink-muted">
                      {t(locale, "cityOptional")}
                    </label>
                    <input
                      id="chk-city"
                      name="shippingCity"
                      type="text"
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      className="h-10 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-addr" className="mb-1.5 block text-xs font-medium text-ink-muted">
                      {t(locale, "addressOptional")}
                    </label>
                    <input
                      id="chk-addr"
                      name="shippingAddress"
                      type="text"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="h-10 w-full rounded-xl border border-line bg-background px-3.5 text-sm text-ink focus:border-navy focus:bg-surface focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method: Cash on Delivery & CliQ (REQUIRED name + proof image + 24h notice) */}
              <div className="rounded-2xl border border-line bg-surface p-6 soft-shadow">
                <h2 className="text-base font-bold text-ink">{t(locale, "paymentTitle")}</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(["Cash on Delivery", "CliQ (On Checkout)"] as PaymentMethod[]).map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`h-13 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                          active
                            ? "border-[#071A4A] bg-[#071A4A] text-white dark:border-navy dark:bg-navy"
                            : "border-line bg-background text-ink-secondary hover:border-navy hover:text-ink"
                        }`}
                      >
                        {method === "Cash on Delivery" ? t(locale, "cod") : t(locale, "cliq")}
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === "CliQ (On Checkout)" && (
                  <div className="mt-4 space-y-4 rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 dark:border-amber-700/70 dark:bg-amber-950/30">
                    <div className="flex items-start gap-2.5 text-xs font-semibold leading-relaxed text-amber-900 dark:text-amber-200">
                      <Clock size={16} className="mt-0.5 shrink-0" />
                      <span>{t(locale, "cliqWaitNotice")}</span>
                    </div>

                    <div>
                      <label htmlFor="chk-cliq-name" className="mb-1.5 block text-xs font-semibold text-ink">
                        {t(locale, "cliqSenderLabel")} *
                      </label>
                      <input
                        id="chk-cliq-name"
                        name="cliqSenderName"
                        type="text"
                        required
                        value={cliqSenderName}
                        onChange={(e) => setCliqSenderName(e.target.value)}
                        placeholder={t(locale, "cliqSenderPlaceholder")}
                        className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus:border-navy focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-ink">
                        {t(locale, "cliqProofLabel")} *
                      </label>
                      <label className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-navy">
                        <Upload size={16} strokeWidth={1.75} />
                        <span>
                          {cliqProofImage ? t(locale, "cliqProofReady") : t(locale, "cliqProofUpload")}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProofUpload}
                          className="hidden"
                        />
                      </label>
                      {cliqProofImage && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface p-2">
                          <img
                            src={cliqProofImage}
                            alt="CliQ payment proof preview"
                            className="max-h-48 w-full rounded-lg object-contain"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-signal-red/50 bg-signal-red/10 px-4 py-3 text-sm font-medium text-signal-red">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="flex h-13 w-full items-center justify-center rounded-xl bg-signal-red text-base font-bold text-white transition-colors hover:bg-signal-red-hover"
              >
                {t(locale, "placeOrder")} — {formatMoney(total, locale)}
              </button>
            </form>

            <aside className="lg:col-span-5">
              <div className="rounded-2xl border border-line bg-surface p-6 soft-shadow">
                <h2 className="border-b border-line pb-3 text-base font-bold text-ink">
                  {t(locale, "shoppingCart")} ({cart.reduce((s, i) => s + i.quantity, 0)})
                </h2>
                <ul className="divide-y divide-line">
                  {cart.map((item) => (
                    <li key={item.productId} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {locale === "ar" && item.nameAr ? item.nameAr : item.name}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {t(locale, "qty")}: {item.quantity}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-ink">
                        {formatMoney(item.price * item.quantity, locale)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
                  <div className="flex justify-between text-ink-secondary">
                    <span>{t(locale, "subtotal")}</span>
                    <span className="font-mono tabular-nums text-ink">
                      {formatMoney(cartSubtotal, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between text-ink-secondary">
                    <span>
                      {t(locale, "shipping")} ({locale === "ar" ? selectedProvince.ar : selectedProvince.en})
                    </span>
                    <span className="font-mono tabular-nums text-ink">
                      {formatMoney(shipping, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-line pt-2.5 text-base font-bold text-ink">
                    <span>{t(locale, "total")}</span>
                    <span className="font-mono tabular-nums text-navy">
                      {formatMoney(total, locale)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-line pt-4 text-xs text-ink-muted">
                  <ShieldCheck size={15} strokeWidth={1.75} className="text-navy" />
                  <span>{t(locale, "deliveryPerk")}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
