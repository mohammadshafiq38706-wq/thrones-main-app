"use client";

import { useState } from "react";
import Link from "next/link";
import "./verification.css";

type Plan = "weekly" | "monthly" | "yearly";

const plans = {
  weekly: { label: "Weekly", price: 59, period: "per week", note: "A flexible 7-day membership" },
  monthly: { label: "Monthly", price: 199, period: "per month", note: "Flexible monthly subscription" },
  yearly: { label: "Yearly", price: 1999, period: "per year", note: "Save ₹389 compared with 12 monthly payments" },
};

export default function CreatorVerificationPage() {
  const [plan, setPlan] = useState<Plan>("yearly");

  return (
    <main className="cv-page">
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
          <div className="cv-plan-top"><span>VERIFICATION MEMBERSHIP</span><span className="cv-live-dot">● Plans</span></div>
          <h2>Choose your plan</h2>
          <button type="button" className={`cv-plan ${plan === "weekly" ? "selected" : ""}`} onClick={() => setPlan("weekly")} aria-pressed={plan === "weekly"}>
            <span className="cv-radio" /><span className="cv-plan-copy"><b>Weekly</b><small>{plans.weekly.note}</small></span><strong>₹59<small>/wk</small></strong>
          </button>
          <button type="button" className={`cv-plan ${plan === "monthly" ? "selected" : ""}`} onClick={() => setPlan("monthly")} aria-pressed={plan === "monthly"}>
            <span className="cv-radio" /><span className="cv-plan-copy"><b>Monthly</b><small>{plans.monthly.note}</small></span><strong>₹199<small>/mo</small></strong>
          </button>
          <button type="button" className={`cv-plan ${plan === "yearly" ? "selected" : ""}`} onClick={() => setPlan("yearly")} aria-pressed={plan === "yearly"}>
            <span className="cv-radio" /><span className="cv-plan-copy"><b>Yearly <em>BEST VALUE</em></b><small>{plans.yearly.note}</small></span><strong>₹1,999<small>/yr</small></strong>
          </button>
          <div className="cv-total"><span>Selected plan</span><b>{plans[plan].label}</b></div>
          <div className="cv-total cv-total-price"><span>Subscription price</span><b>₹{plans[plan].price.toLocaleString("en-IN")} <small>{plans[plan].period}</small></b></div>
          <button type="button" className="cv-apply" disabled>Applications & secure payment opening soon</button>
          <p className="cv-security">🔒 Secure applications will open after payment gateway and private identity-document storage are configured.</p>
          <p className="cv-review-note">Payment does not guarantee verification. Your identity must be reviewed and approved by the THRONES team before the badge is activated.</p>
        </aside>
      </section>

      <footer className="cv-footer">THRONES · Beyond Entertainment <span>Verification is subject to review and approval.</span></footer>
    </main>
  );
}
