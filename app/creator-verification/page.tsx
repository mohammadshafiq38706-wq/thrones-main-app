"use client";


import PageBuilderScreenContent from "../components/PageBuilderScreenContent";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "../lib/supabase";
import "./verification.css";

type Plan = "weekly" | "monthly" | "yearly";

const UPI_ID = "8174023980@ybl";
const plans = {
  weekly: { label: "Weekly", price: 59, period: "per week", note: "A flexible 7-day membership" },
  monthly: { label: "Monthly", price: 199, period: "per month", note: "Flexible monthly subscription" },
  yearly: { label: "Yearly", price: 1999, period: "per year", note: "Save ₹389 compared with 12 monthly payments" },
};

export default function CreatorVerificationPage() {
  const [plan, setPlan] = useState<Plan>("yearly");
  const [utr, setUtr] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const upiUrl = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=THRONES&am=${plans[plan].price}&cu=INR&tn=${encodeURIComponent("THRONES Creator Verification " + plan)}`;

  async function submitPaymentReference(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const normalized = utr.trim().replace(/\s+/g, "").toUpperCase();
    if (!/^[A-Z0-9-]{8,32}$/.test(normalized)) {
      setError("Enter the UPI transaction reference (8–32 letters or digits).");
      return;
    }

    setBusy(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        throw new Error("Please sign in to your THRONES account before submitting the UTR.");
      }
      const { error: submitError } = await supabase.rpc("submit_creator_verification_payment", {
        p_plan_type: plan,
        p_utr: normalized,
      });
      if (submitError) throw submitError;
      setUtr("");
      setMessage("UTR submitted successfully. Payment remains pending until THRONES manually confirms the funds received.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit your payment reference. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="cv-page">
      <PageBuilderScreenContent screen="creator-verification" />
      <div className="cv-orb cv-orb-one" />
      <div className="cv-orb cv-orb-two" />
      <header className="cv-header">
        <Link href="/profile" className="cv-brand">THRONES<span>.</span></Link>
        <Link href="/profile" className="cv-back">← Back to profile</Link>
      </header>

      <section className="cv-hero">
        <div className="cv-kicker">✦ CREATOR IDENTITY</div>
        <div className="cv-emblem" aria-hidden="true">♛</div>
        <h1>Creator <span>Verification</span></h1>
        <p className="cv-lead">Your identity. Your credibility. Your crown.</p>
        <div className="cv-badge-preview"><span>✓</span> THRONES ROYAL VERIFIED</div>
      </section>

      <section className="cv-layout">
        <div className="cv-benefits">
          <h2>More than a badge</h2>
          <p className="cv-muted">A verification service designed to help authentic creators build a trusted presence.</p>
          {[
            ["♛", "Royal Blue Crown badge", "Show your verified identity on your profile, videos, Shorts and comments."],
            ["◈", "Identity review", "A human review helps confirm that your account represents you or your brand."],
            ["⛨", "Impersonation protection", "Priority review routing for reports involving impersonation."],
            ["✦", "Priority creator support", "Get priority handling for eligible creator-support requests."],
            ["◎", "Premium profile presence", "A consistent verified identity marker across your creator presence."],
          ].map(([icon, title, description]) => (
            <article className="cv-benefit" key={title}>
              <span className="cv-benefit-icon">{icon}</span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </article>
          ))}
        </div>

        <aside className="cv-plan-card">
          <div className="cv-plan-top"><span>VERIFICATION MEMBERSHIP</span><span className="cv-live-dot">● MANUAL UPI</span></div>
          <h2>Choose your plan</h2>
          {(["weekly", "monthly", "yearly"] as Plan[]).map((key) => (
            <button
              type="button"
              key={key}
              className={`cv-plan ${plan === key ? "selected" : ""}`}
              onClick={() => setPlan(key)}
              aria-pressed={plan === key}
            >
              <span className="cv-radio" />
              <span className="cv-plan-copy">
                <b>{plans[key].label} {key === "yearly" && <em>BEST VALUE</em>}</b>
                <small>{plans[key].note}</small>
              </span>
              <strong>₹{plans[key].price.toLocaleString("en-IN")}<small>/{key === "weekly" ? "wk" : key === "monthly" ? "mo" : "yr"}</small></strong>
            </button>
          ))}
          <div className="cv-total"><span>Selected plan</span><b>{plans[plan].label}</b></div>
          <div className="cv-total cv-total-price"><span>Pay exactly</span><b>₹{plans[plan].price.toLocaleString("en-IN")} <small>INR</small></b></div>

          <div className="cv-upi-box">
            <div><small>PAY TO · THRONES</small><strong>{UPI_ID}</strong></div>
            <button type="button" className="cv-copy" onClick={async () => {
              try {
                await navigator.clipboard.writeText(UPI_ID);
                setMessage("UPI ID copied. Complete payment and submit your UTR below.");
                setError("");
              } catch {
                setError("Could not copy automatically. Please copy the UPI ID manually.");
              }
            }}>Copy UPI ID</button>
          </div>

          <div className="cv-upi-qr" aria-label="Scan this QR code with any UPI app to pay THRONES">
            <QRCodeSVG value={upiUrl} size={184} level="M" includeMargin bgColor="#FFFFFF" fgColor="#090D18" />
            <span>Scan with any UPI app</span>
            <small>Amount ₹{plans[plan].price.toLocaleString("en-IN")} · THRONES</small>
          </div>

          <a className="cv-apply cv-pay-now" href={upiUrl}>Open UPI app · Pay ₹{plans[plan].price.toLocaleString("en-IN")}</a>
          <p className="cv-security">After paying, return here and submit the UPI transaction reference (UTR). A payment screenshot alone is not confirmation.</p>

          <form className="cv-utr-form" onSubmit={submitPaymentReference}>
            <label htmlFor="cv-utr">UPI transaction reference / UTR</label>
            <input
              id="cv-utr"
              value={utr}
              onChange={(event) => setUtr(event.target.value)}
              maxLength={32}
              minLength={8}
              autoComplete="off"
              placeholder="Enter 8–32 character UTR"
              required
            />
            <button className="cv-apply cv-submit" type="submit" disabled={busy}>
              {busy ? "Submitting…" : "Submit payment reference"}
            </button>
          </form>
          {error && <p className="cv-feedback cv-error" role="alert">{error}</p>}
          {message && <p className="cv-feedback cv-success" role="status">{message}</p>}
          <p className="cv-review-note">Submitting a UTR does not mark payment as paid. THRONES checks the actual received funds manually. Identity review is separate, and the verified badge activates only after payment and identity approval.</p>
        </aside>
      </section>

      <footer className="cv-footer">THRONES · Beyond Entertainment <span>Verification is subject to review and approval.</span></footer>
    </main>
  );
}
